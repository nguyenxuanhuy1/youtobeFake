import { View } from 'react-native';
import { colors } from '@/theme';

// Tab "Ủng hộ" chỉ mở popup QR (xử lý ở _layout qua listener tabPress),
// nên màn này gần như không bao giờ thực sự hiển thị.
export default function DonateScreen() {
  return <View style={{ flex: 1, backgroundColor: colors.background }} />;
}
