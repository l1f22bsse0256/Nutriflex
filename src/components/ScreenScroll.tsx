import { ScrollView, StyleSheet, View, type ScrollViewProps, type ViewStyle } from 'react-native';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import { STACK_BOTTOM_PAD } from '../theme/responsive';

type Props = ScrollViewProps & {
  withTabBar?: boolean;
  contentStyle?: ViewStyle;
  maxWidth?: boolean;
};

/** Responsive ScrollView with safe horizontal + bottom padding */
export function ScreenScroll({
  children,
  style,
  contentContainerStyle,
  contentStyle,
  withTabBar = false,
  maxWidth = false,
  ...rest
}: Props) {
  const { horizontalPad, tabBarOffset, contentMaxWidth } = useResponsiveLayout();

  return (
    <ScrollView
      style={[styles.flex, style]}
      contentContainerStyle={[
        styles.content,
        {
          paddingHorizontal: horizontalPad,
          paddingBottom: withTabBar ? tabBarOffset : STACK_BOTTOM_PAD,
        },
        contentStyle,
        contentContainerStyle,
      ]}
      showsVerticalScrollIndicator={false}
      {...rest}
    >
      {maxWidth ? (
        <View style={[styles.centered, { maxWidth: contentMaxWidth, width: '100%', alignSelf: 'center' }]}>
          {children}
        </View>
      ) : (
        children
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { width: '100%', alignSelf: 'center', flexGrow: 1 },
  centered: { flexGrow: 1, width: '100%' },
});
