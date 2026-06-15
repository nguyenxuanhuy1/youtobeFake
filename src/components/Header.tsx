import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing } from '@/theme';

export default function Header() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: insets.top + spacing.sm }]}>
      <View style={styles.logoRow}>
        <Ionicons name="logo-youtube" size={28} color={colors.primary} />
        <Text style={styles.logo}>MyTube</Text>
      </View>
      <Pressable onPress={() => router.push('/(tabs)/search')} hitSlop={12}>
        <Ionicons name="search" size={24} color={colors.text} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    backgroundColor: colors.background,
  },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  logo: { color: colors.text, fontSize: 20, fontWeight: '800', letterSpacing: -0.5 },
});
