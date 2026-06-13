import { MotiView } from 'moti';
import { StyleSheet } from 'react-native';
import { theme } from '../../theme';

type Props = {
  width: number;
  height: number;
  borderRadius?: number;
};

export function SkeletonBox({ width, height, borderRadius = theme.radius.md }: Props) {
  return (
    <MotiView
      from={{ opacity: 0.45 }}
      animate={{ opacity: 0.85 }}
      transition={{ type: 'timing', duration: 900, loop: true }}
      style={[styles.box, { width, height, borderRadius }]}
    />
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: theme.colors.border },
});
