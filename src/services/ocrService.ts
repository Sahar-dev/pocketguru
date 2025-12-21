import { launchCamera, CameraOptions } from 'react-native-image-picker';
import TextRecognition from '@react-native-ml-kit/text-recognition';

interface ReceiptResult {
  uri: string;
  text: string;
}

export const captureReceiptWithOcr = async (): Promise<ReceiptResult | undefined> => {
  const options: CameraOptions = {
    mediaType: 'photo',
    includeBase64: true,
    saveToPhotos: false
  };
  const result = await launchCamera(options);
  if (result.didCancel || !result.assets?.[0]?.uri) {
    return undefined;
  }

  const asset = result.assets[0];
  const uri = asset.uri!;
  const ocr = await TextRecognition.recognize(uri);
  return {
    uri,
    text: ocr.text ?? ''
  };
};
