// Route wrapper: pulls params & renders pure component. Avoids navigation hook use when reused elsewhere.
import { VerifyOtp } from '@/components/auth/VerifyOtp';
import { router, useLocalSearchParams } from 'expo-router';

export default function VerifyOtpRoute() {
  const { email } = useLocalSearchParams<{ email?: string }>();
  
  const handleBack = () => {
    router.back();
  };
  
  const handleVerifySuccess = () => {
    router.replace('/login');
  };
  
  return (
    <VerifyOtp 
      email={email} 
      onBack={handleBack}
      onVerifySuccess={handleVerifySuccess}
    />
  );
}