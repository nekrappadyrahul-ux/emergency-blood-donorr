import React from 'react';
import { EmailOtpAuthCard } from '../Auth/EmailOtpAuth';

interface PatientLoginProps {
  onSuccess: () => void;
}

export const PatientLogin: React.FC<PatientLoginProps> = ({ onSuccess }) => {
  return (
    <EmailOtpAuthCard
      defaultRole="patient"
      title="Patient Portal Sign In"
      subtitle="Verify your email via Supabase OTP to send emergency blood requests and track live updates."
      onSuccess={onSuccess}
    />
  );
};
