import { MotiView } from 'moti';
import { StyleSheet, View } from 'react-native';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';

export function AnimatedBlobs() {
  const { wp, hp } = useResponsiveLayout();
  const blobA = wp(55);
  const blobB = wp(45);
  const blobC = wp(35);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <MotiView
        from={{ translateY: 0, scale: 1 }}
        animate={{ translateY: -18, scale: 1.08 }}
        transition={{ type: 'timing', duration: 4200, loop: true }}
        style={[
          styles.blob,
          {
            width: blobA,
            height: blobA,
            top: hp(10),
            right: -wp(15),
            backgroundColor: 'rgba(13, 148, 136, 0.14)',
          },
        ]}
      />
      <MotiView
        from={{ translateY: 0, scale: 1 }}
        animate={{ translateY: 14, scale: 0.92 }}
        transition={{ type: 'timing', duration: 3600, loop: true }}
        style={[
          styles.blob,
          {
            width: blobB,
            height: blobB,
            bottom: hp(20),
            left: -wp(12),
            backgroundColor: 'rgba(16, 185, 129, 0.12)',
          },
        ]}
      />
      <MotiView
        from={{ opacity: 0.5 }}
        animate={{ opacity: 0.85 }}
        transition={{ type: 'timing', duration: 2800, loop: true }}
        style={[
          styles.blob,
          {
            width: blobC,
            height: blobC,
            top: '42%',
            left: '35%',
            backgroundColor: 'rgba(37, 99, 235, 0.08)',
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  blob: { position: 'absolute', borderRadius: 999 },
});
