import { SearchLocation } from '@/services/geocodingService';
import { SafeRoute } from '@/services/safeRoutesService';
import { FeedbackTag, RouteFeedback } from '@/types/routes';
import { Feather } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

interface FeedbackModalProps {
  isVisible: boolean;
  route: SafeRoute | null;
  originLocation: SearchLocation;
  destinationLocation: SearchLocation;
  onClose: () => void;
  onSubmit: (feedback: Omit<RouteFeedback, 'id' | 'timestamp' | 'location'>) => void;
}

interface StarRatingProps {
  rating: number;
  onRatingChange: (rating: 1 | 2 | 3 | 4 | 5) => void;
  title: string;
  icon: string;
}

const StarRating: React.FC<StarRatingProps> = ({ rating, onRatingChange, title, icon }) => {
  return (
    <View className="mb-6">
      <View className="flex-row items-center mb-3">
        <Feather name={icon as any} size={20} color="#10b981" />
        <Text className="text-white font-semibold text-base ml-2">{title}</Text>
      </View>
      <View className="flex-row justify-center space-x-2">
        {[1, 2, 3, 4, 5].map((star) => (
          <TouchableOpacity
            key={star}
            onPress={() => onRatingChange(star as 1 | 2 | 3 | 4 | 5)}
            className="p-2"
          >
            <Feather
              name="star"
              size={32}
              color={star <= rating ? '#FFD700' : '#64748b'}
              fill={star <= rating ? '#FFD700' : 'transparent'}
            />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

interface TagButtonProps {
  tag: FeedbackTag;
  isSelected: boolean;
  onPress: () => void;
  label: string;
  color: 'green' | 'red' | 'yellow' | 'blue';
}

const TagButton: React.FC<TagButtonProps> = ({ tag, isSelected, onPress, label, color }) => {
  const colorClasses = {
    green: isSelected ? 'bg-green-600' : 'bg-card border-green-600',
    red: isSelected ? 'bg-red-600' : 'bg-card border-red-600',
    yellow: isSelected ? 'bg-yellow-600' : 'bg-card border-yellow-600',
    blue: isSelected ? 'bg-blue-600' : 'bg-card border-blue-600',
  };

  return (
    <TouchableOpacity
      onPress={onPress}
      className={`px-4 py-2 rounded-full border mr-2 mb-2 ${colorClasses[color]}`}
    >
      <Text className={`text-sm font-medium ${isSelected ? 'text-white' : 'text-slate-300'}`}>
        {label}
      </Text>
    </TouchableOpacity>
  );
};

export const FeedbackModal: React.FC<FeedbackModalProps> = ({
  isVisible,
  route,
  originLocation,
  destinationLocation,
  onClose,
  onSubmit,
}) => {
  const [overallRating, setOverallRating] = useState<1 | 2 | 3 | 4 | 5>(5);
  const [safetyRating, setSafetyRating] = useState<1 | 2 | 3 | 4 | 5>(5);
  const [speedRating, setSpeedRating] = useState<1 | 2 | 3 | 4 | 5>(5);
  const [lightingRating, setLightingRating] = useState<1 | 2 | 3 | 4 | 5>(5);
  const [selectedTags, setSelectedTags] = useState<FeedbackTag[]>([]);
  const [comment, setComment] = useState('');

  const tagCategories = {
    safety: [
      { tag: 'FELT_SAFE' as FeedbackTag, label: 'Felt Safe', color: 'green' as const },
      { tag: 'FELT_UNSAFE' as FeedbackTag, label: 'Felt Unsafe', color: 'red' as const },
      { tag: 'HARASSMENT_INCIDENT' as FeedbackTag, label: 'Harassment', color: 'red' as const },
      { tag: 'POLICE_PRESENCE' as FeedbackTag, label: 'Police Present', color: 'green' as const },
      { tag: 'NO_SECURITY' as FeedbackTag, label: 'No Security', color: 'red' as const },
    ],
    lighting: [
      { tag: 'WELL_LIT' as FeedbackTag, label: 'Well Lit', color: 'green' as const },
      { tag: 'POORLY_LIT' as FeedbackTag, label: 'Poorly Lit', color: 'red' as const },
      { tag: 'GOOD_VISIBILITY' as FeedbackTag, label: 'Good Visibility', color: 'green' as const },
      { tag: 'POOR_VISIBILITY' as FeedbackTag, label: 'Poor Visibility', color: 'red' as const },
    ],
    environment: [
      { tag: 'CROWDED' as FeedbackTag, label: 'Crowded', color: 'blue' as const },
      { tag: 'ISOLATED' as FeedbackTag, label: 'Isolated', color: 'yellow' as const },
      { tag: 'GOOD_INFRASTRUCTURE' as FeedbackTag, label: 'Good Roads', color: 'green' as const },
      { tag: 'POOR_ROADS' as FeedbackTag, label: 'Poor Roads', color: 'red' as const },
      { tag: 'CONSTRUCTION' as FeedbackTag, label: 'Construction', color: 'yellow' as const },
    ],
  };

  const handleTagPress = (tag: FeedbackTag) => {
    setSelectedTags(prev => 
      prev.includes(tag) 
        ? prev.filter(t => t !== tag)
        : [...prev, tag]
    );
  };

  const handleSubmit = () => {
    if (!route) return;

    // Validate required fields
    if (selectedTags.length === 0) {
      Alert.alert('Missing Information', 'Please select at least one tag to describe your experience.');
      return;
    }

    // Build feedback object with only defined values
    const feedback: Omit<RouteFeedback, 'id' | 'timestamp' | 'location'> = {
      routeId: route.id,
      userId: 'current-user', // This should come from auth context
      rating: overallRating,
      safetyRating,
      speedRating,
      tags: selectedTags,
      ...(lightingRating && { lightingRating }), // Only include if set
      ...(comment.trim() && { comment: comment.trim() }), // Only include if not empty
      origin: originLocation.name,
      destination: destinationLocation.name,
    };

    
    onSubmit(feedback);
  };

  const resetForm = () => {
    setOverallRating(5);
    setSafetyRating(5);
    setSpeedRating(5);
    setLightingRating(5);
    setSelectedTags([]);
    setComment('');
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  if (!route) return null;

  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View className="flex-1 bg-primary">
        {/* Header */}
        <View className="flex-row items-center justify-between p-4 border-b border-slate-700">
          <View className="flex-1">
            <Text className="text-white font-bold text-lg">Route Feedback</Text>
            <Text className="text-slate-400 text-sm">
              Help others stay safe by sharing your experience
            </Text>
          </View>
          <TouchableOpacity
            onPress={handleClose}
            className="w-10 h-10 bg-card rounded-full justify-center items-center"
          >
            <Feather name="x" size={20} color="white" />
          </TouchableOpacity>
        </View>

        <ScrollView className="flex-1 p-4" showsVerticalScrollIndicator={false}>
          {/* Route Info */}
          <View className="bg-card rounded-2xl p-4 mb-6">
            <Text className="text-white font-semibold text-base mb-2">Route Details</Text>
            <View className="flex-row items-center space-x-4">
              <View className="flex-1">
                <Text className="text-slate-300 text-sm">Safety Score</Text>
                <Text className="text-white font-medium">{route.safetyScore}/100</Text>
              </View>
              <View className="flex-1">
                <Text className="text-slate-300 text-sm">Duration</Text>
                <Text className="text-white font-medium">{route.duration}</Text>
              </View>
              <View className="flex-1">
                <Text className="text-slate-300 text-sm">Distance</Text>
                <Text className="text-white font-medium">{route.distance}</Text>
              </View>
            </View>
          </View>

          {/* Ratings */}
          <StarRating
            rating={overallRating}
            onRatingChange={setOverallRating}
            title="Overall Experience"
            icon="heart"
          />

          <StarRating
            rating={safetyRating}
            onRatingChange={setSafetyRating}
            title="Safety Level"
            icon="shield"
          />

          <StarRating
            rating={speedRating}
            onRatingChange={setSpeedRating}
            title="Route Efficiency"
            icon="clock"
          />

          <StarRating
            rating={lightingRating}
            onRatingChange={setLightingRating}
            title="Lighting Quality"
            icon="sun"
          />

          {/* Tags Section */}
          <View className="mb-6">
            <Text className="text-white font-semibold text-base mb-4">
              Describe Your Experience (Select all that apply)
            </Text>

            <Text className="text-slate-400 text-sm mb-3">Safety</Text>
            <View className="flex-row flex-wrap mb-4">
              {tagCategories.safety.map(({ tag, label, color }) => (
                <TagButton
                  key={tag}
                  tag={tag}
                  label={label}
                  color={color}
                  isSelected={selectedTags.includes(tag)}
                  onPress={() => handleTagPress(tag)}
                />
              ))}
            </View>

            <Text className="text-slate-400 text-sm mb-3">Lighting & Visibility</Text>
            <View className="flex-row flex-wrap mb-4">
              {tagCategories.lighting.map(({ tag, label, color }) => (
                <TagButton
                  key={tag}
                  tag={tag}
                  label={label}
                  color={color}
                  isSelected={selectedTags.includes(tag)}
                  onPress={() => handleTagPress(tag)}
                />
              ))}
            </View>

            <Text className="text-slate-400 text-sm mb-3">Environment</Text>
            <View className="flex-row flex-wrap mb-4">
              {tagCategories.environment.map(({ tag, label, color }) => (
                <TagButton
                  key={tag}
                  tag={tag}
                  label={label}
                  color={color}
                  isSelected={selectedTags.includes(tag)}
                  onPress={() => handleTagPress(tag)}
                />
              ))}
            </View>
          </View>

          {/* Comment Section */}
          <View className="mb-6">
            <Text className="text-white font-semibold text-base mb-3">
              Additional Comments (Optional)
            </Text>
            <TextInput
              value={comment}
              onChangeText={setComment}
              placeholder="Share any additional details that might help other women stay safe..."
              placeholderTextColor="#64748b"
              className="bg-card border border-slate-700 rounded-2xl p-4 text-white min-h-[100px]"
              multiline={true}
              textAlignVertical="top"
            />
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            onPress={handleSubmit}
            className="bg-brand rounded-2xl px-6 py-4 flex-row items-center justify-center mb-8"
            activeOpacity={0.8}
          >
            <Feather name="send" size={20} color="white" />
            <Text className="text-white font-semibold text-base ml-2">
              Submit Feedback
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </Modal>
  );
};