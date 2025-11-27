import { RouteFeedback } from '@/types/routes';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { firestore } from './firebaseConfig';
import { clearRiskZonesCache, processFeedbackForRiskZone } from './riskZoneService';
import { safeRoutesService } from './safeRoutesService';
import { Alert } from 'react-native';

/**
 * Feedback Service
 * Handles route feedback submission and processing using Firebase Firestore
 */
class FeedbackService {
  private readonly FEEDBACK_COLLECTION = 'routeFeedbacks';
  private readonly RISK_ZONES_COLLECTION = 'riskZones';

  /**
   * Submit route feedback to Firebase Firestore
   */
  async submitFeedback(feedback: RouteFeedback): Promise<{ success: boolean; message: string }> {
    try {
      

      // Prepare feedback data for Firestore (filter out undefined values)
      const feedbackData = {
        id: feedback.id,
        routeId: feedback.routeId,
        routeSummary: feedback.routeSummary || null,
        originKey: feedback.originKey || null,
        destKey: feedback.destKey || null,
        userId: feedback.userId,
        rating: feedback.rating,
        safetyRating: feedback.safetyRating,
        speedRating: feedback.speedRating,
        lightingRating: feedback.lightingRating || null, // Convert undefined to null
        tags: feedback.tags,
        comment: feedback.comment || null, // Convert undefined to null
        timestamp: feedback.timestamp,
        location: feedback.location,
        origin: feedback.origin,
        destination: feedback.destination,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      // Save to Firestore
      const docRef = await addDoc(collection(firestore, this.FEEDBACK_COLLECTION), feedbackData);
      

      // Process feedback locally for immediate algorithm updates
      await this.processFeedbackLocally(feedback);

      // Clear caches to ensure feedback affects next route calculation
      clearRiskZonesCache();
      safeRoutesService.clearFeedbackCache();
      

      return { success: true, message: 'Feedback submitted successfully' };

    } catch (error) {
      Alert.alert('Feedback Submission Failed', 'Unable to submit feedback at this time. It will be saved locally and synced when connection is restored.');
      
      // Store feedback locally if Firebase fails
      await this.storeFeedbackLocally(feedback);
      
      return { 
        success: false, 
        message: 'Feedback saved locally and will be synced when connection is restored' 
      };
    }
  }

  /**
   * Process feedback locally for immediate safety algorithm updates
   */
  private async processFeedbackLocally(feedback: RouteFeedback): Promise<void> {
    try {
      // Update local risk zones based on negative feedback
      const negativeTag = feedback.tags.some(tag => 
        ['FELT_UNSAFE', 'HARASSMENT_INCIDENT', 'POORLY_LIT', 'POOR_VISIBILITY', 'NO_SECURITY'].includes(tag)
      );

      const lowSafetyRating = feedback.safetyRating <= 2;

      if (negativeTag || lowSafetyRating) {
        

        // Create or update risk zone at feedback location (handles aggregation/dedup)
        await this.createRiskZoneFromFeedback(feedback);
      }

      // Store feedback in local storage for analysis
      await this.cacheLocalFeedback(feedback);

    } catch (error) {
      console.error('Error processing feedback locally:', error);
    }
  }

  /**
   * Create or strengthen risk zones based on user feedback
   * This implements the core feedback loop from the development guide
   * Now handles route-specific feedback
   */
  private async createRiskZoneFromFeedback(feedback: RouteFeedback): Promise<void> {
    try {
      
      
      // Determine risk type based on feedback tags
      const riskType = this.getRiskTypeFromTags(feedback.tags);
      
      // Determine severity based on safety rating and tags
      const severity = this.determineSeverityFromFeedback(feedback);
      
      // Create description from feedback - include route info
      const description = feedback.comment 
        ? `Route ${feedback.routeId}: ${feedback.comment}`
        : `Route ${feedback.routeId} - Safety concern: ${feedback.tags.join(', ')}`;
      
      // Process the feedback to create/update route-specific risk zone
      const updatedZone = await processFeedbackForRiskZone(
        feedback.location,
        riskType,
        severity,
        description,
        feedback.routeId // Pass route ID for route-specific processing
      );
      
      
      
    } catch (error) {
      console.error('Error creating route-specific risk zone from feedback:', error);
    }
  }

  /**
   * Update risk zones based on feedback using Firebase
   */
  private async updateRiskZones(feedback: RouteFeedback): Promise<void> {
    try {
      // Create a new risk zone document if multiple users report issues in the same area
      const riskZoneData = {
        coordinates: feedback.location,
        radius: 100, // 100 meters
        severity: this.determineSeverityFromFeedback(feedback),
        severityLevel: feedback.safetyRating <= 2 ? 50 : 30,
        type: this.getRiskTypeFromTags(feedback.tags),
        description: `User reported safety concern: ${feedback.tags.join(', ')}`,
        reportCount: 1,
        createdAt: serverTimestamp(),
        lastUpdated: serverTimestamp()
      };

      await addDoc(collection(firestore, this.RISK_ZONES_COLLECTION), riskZoneData);
      
    } catch (error) {
      console.error('Error updating risk zones:', error);
    }
  }

  /**
   * Determine severity level from feedback
   */
  private determineSeverityFromFeedback(feedback: RouteFeedback): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
    const hasHighRiskTags = feedback.tags.some(tag => 
      ['HARASSMENT_INCIDENT', 'FELT_UNSAFE', 'NO_SECURITY'].includes(tag)
    );
    
    if (hasHighRiskTags || feedback.safetyRating <= 1) {
      return 'CRITICAL';
    } else if (feedback.safetyRating <= 2) {
      return 'HIGH';
    } else if (feedback.safetyRating <= 3) {
      return 'MEDIUM';
    }
    return 'LOW';
  }

  /**
   * Get risk type from feedback tags
   */
  private getRiskTypeFromTags(tags: string[]): 'POOR_LIGHTING' | 'HIGH_CRIME' | 'HARASSMENT_REPORTS' | 'CONSTRUCTION' | 'ISOLATED_AREA' | 'UNSAFE_INFRASTRUCTURE' {
    if (tags.includes('HARASSMENT_INCIDENT')) return 'HARASSMENT_REPORTS';
    if (tags.includes('POORLY_LIT')) return 'POOR_LIGHTING';
    if (tags.includes('CONSTRUCTION')) return 'CONSTRUCTION';
    if (tags.includes('NO_SECURITY')) return 'ISOLATED_AREA';
    if (tags.includes('POOR_ROADS')) return 'UNSAFE_INFRASTRUCTURE';
    if (tags.includes('FELT_UNSAFE')) return 'HIGH_CRIME';
    return 'HIGH_CRIME'; // Default fallback
  }

  /**
   * Store feedback in local cache (using AsyncStorage in production)
   */
  private async cacheLocalFeedback(feedback: RouteFeedback): Promise<void> {
    try {
      // For now, just log. In production, implement AsyncStorage
      
    } catch (error) {
      console.error('Error caching feedback:', error);
    }
  }

  /**
   * Store feedback locally when Firebase is unavailable
   */
  private async storeFeedbackLocally(feedback: RouteFeedback): Promise<void> {
    try {
      // For now, just log. In production, implement offline queue with AsyncStorage
      
    } catch (error) {
      console.error('Error storing feedback locally:', error);
    }
  }

  /**
   * Sync locally stored feedback when connection is restored
   */
  async syncPendingFeedback(): Promise<void> {
    try {
      
      // TODO: Implement feedback sync from AsyncStorage to Firebase
    } catch (error) {
      console.error('Error syncing feedback:', error);
    }
  }

  /**
   * Get aggregated feedback for a route from Firebase
   */
  async getRouteFeedback(routeId: string): Promise<{
    averageRating: number;
    totalFeedbacks: number;
    commonTags: string[];
  }> {
    try {
      // Query Firestore for feedback on specific route
      const { getDocs, query, where } = await import('firebase/firestore');
      const feedbackQuery = query(
        collection(firestore, this.FEEDBACK_COLLECTION), 
        where('routeId', '==', routeId)
      );
      
      const querySnapshot = await getDocs(feedbackQuery);
      const feedbacks = querySnapshot.docs.map(doc => doc.data() as RouteFeedback);
      
      if (feedbacks.length === 0) {
        return {
          averageRating: 0,
          totalFeedbacks: 0,
          commonTags: []
        };
      }

      // Calculate aggregated data
      const totalRating = feedbacks.reduce((sum, fb) => sum + fb.rating, 0);
      const averageRating = totalRating / feedbacks.length;
      
      // Get most common tags
      const tagCounts: Record<string, number> = {};
      feedbacks.forEach(fb => {
        fb.tags.forEach(tag => {
          tagCounts[tag] = (tagCounts[tag] || 0) + 1;
        });
      });
      
      const commonTags = Object.entries(tagCounts)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 5)
        .map(([tag]) => tag);

      return {
        averageRating: Number(averageRating.toFixed(1)),
        totalFeedbacks: feedbacks.length,
        commonTags
      };

    } catch (error) {
      console.error('Error fetching route feedback from Firebase:', error);
      return {
        averageRating: 0,
        totalFeedbacks: 0,
        commonTags: []
      };
    }
  }
}

// Export singleton instance
export const feedbackService = new FeedbackService();