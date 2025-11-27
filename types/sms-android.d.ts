declare module 'react-native-sms' {
  type AndroidSuccessTypes = 'all' | 'inbox' | 'sent' | 'draft' | 'outbox' | 'failed' | 'queued';
  
  interface SendSMSOptions {
    body?: string;
    recipients?: string[];
    successTypes?: AndroidSuccessTypes[];
    allowAndroidSendWithoutReadPermission?: boolean;
    attachment?: {
      url: string;
      iosType?: string;
      iosFilename?: string;
      androidType?: string;
    };
  }
  
  type Callback = (completed: boolean, cancelled: boolean, error: boolean) => void;
  
  const SendSMS: {
    send: (options: SendSMSOptions, callback: Callback) => void;
  };
  
  export default SendSMS;
}
