import { ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { Edge, useSafeAreaInsets } from 'react-native-safe-area-context';

type Props = {
  children: ReactNode;
  style?: ViewStyle;
  edges?: Edge[];
};

/** Safe-area padding via insets (avoids deprecated RN SafeAreaView). */
export function SafeAreaShell({ children, style, edges = ['top', 'bottom', 'left', 'right'] }: Props) {
  const insets = useSafeAreaInsets();
  const padding = {
    paddingTop: edges.includes('top') ? insets.top : 0,
    paddingBottom: edges.includes('bottom') ? insets.bottom : 0,
    paddingLeft: edges.includes('left') ? insets.left : 0,
    paddingRight: edges.includes('right') ? insets.right : 0,
  };

  return <View style={[styles.safe, padding, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
});
