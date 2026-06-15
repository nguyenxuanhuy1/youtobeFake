import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing } from '@/theme';

export default function DonateModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.card} onPress={() => {}}>
          <Pressable style={styles.close} onPress={onClose} hitSlop={8}>
            <Ionicons name="close" size={22} color={colors.text} />
          </Pressable>

          <Image
            source={require('../../assets/images/an-xin.png')}
            style={styles.mascot}
            resizeMode="contain"
          />
          <Text style={styles.title}>Ủng hộ tác giả</Text>
          <Text style={styles.subtitle}>Quét mã QR để mời mình ly cà phê ☕</Text>

          <Image
            source={require('../../assets/images/qr.jpg')}
            style={styles.qr}
            resizeMode="contain"
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: spacing.xl,
    alignItems: 'center',
  },
  close: { position: 'absolute', top: spacing.md, right: spacing.md, zIndex: 1 },
  mascot: { width: 90, height: 90 },
  title: { color: colors.text, fontSize: 20, fontWeight: '800', marginTop: spacing.sm },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 14,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
    textAlign: 'center',
  },
  qr: {
    width: 240,
    height: 240,
    borderRadius: 12,
    backgroundColor: '#fff',
  },
});
