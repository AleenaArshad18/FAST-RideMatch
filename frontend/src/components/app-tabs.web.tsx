import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  TabTriggerSlotProps,
  TabListProps,
} from 'expo-router/ui';
import {
  Pressable,
  useColorScheme,
  useWindowDimensions,
  View,
  StyleSheet,
} from 'react-native';

import { BrandColors, Colors, MaxContentWidth, Spacing } from '@/constants/theme';

import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={{ height: '100%' }} />

      <TabList asChild>
        <CustomTabList>
          <TabTrigger name="home" href="/" asChild>
            <TabButton>Safety</TabButton>
          </TabTrigger>

          <TabTrigger name="explore" href="/explore" asChild>
            <TabButton>Explore</TabButton>
          </TabTrigger>

          <TabTrigger name="driver" href="/driver" asChild>
            <TabButton>Driver</TabButton>
          </TabTrigger>
        </CustomTabList>
      </TabList>
    </Tabs>
  );
}

export function TabButton({
  children,
  isFocused,
  ...props
}: TabTriggerSlotProps) {
  const isCompact = useWindowDimensions().width < 520;
  const { ref, ...buttonProps } = props;

  return (
    <Pressable
      {...buttonProps}
      style={({ pressed }) => (pressed ? styles.pressed : undefined)}
    >
      <ThemedView
        type={isFocused ? 'backgroundSelected' : 'backgroundElement'}
        style={[
          styles.tabButtonView,
          isCompact && styles.tabButtonViewCompact,
        ]}
      >
        <ThemedText
          type="small"
          themeColor={isFocused ? 'text' : 'textSecondary'}
          style={isFocused ? { color: BrandColors.copper, fontWeight: '700' } : undefined}
        >
          {children}
        </ThemedText>
      </ThemedView>
    </Pressable>
  );
}

export function CustomTabList(props: TabListProps) {
  const scheme = useColorScheme();
  const isCompact = useWindowDimensions().width < 520;
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  return (
    <View
      {...props}
      style={[
        styles.tabListContainer,
        isCompact && styles.tabListContainerCompact,
      ]}
    >
      <ThemedView
        type="backgroundElement"
        style={[
          styles.innerContainer,
          isCompact && styles.innerContainerCompact,
        ]}
      >
        <ThemedText type="smallBold" style={styles.brandText}>
          FAST RIDEMATCH
        </ThemedText>

        {props.children}

        <View
          style={[
            styles.brandAccent,
            { backgroundColor: BrandColors.copper },
          ]}
        />
      </ThemedView>
    </View>
  );
}

const styles = StyleSheet.create({
  tabListContainer: {
    position: 'absolute',
    width: '100%',
    padding: Spacing.three,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  tabListContainerCompact: {
    paddingHorizontal: Spacing.one,
  },
  innerContainer: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.five,
    borderRadius: Spacing.five,
    flexDirection: 'row',
    alignItems: 'center',
    flexGrow: 1,
    gap: Spacing.two,
    maxWidth: MaxContentWidth,
  },
  innerContainerCompact: {
    width: '100%',
    flexShrink: 1,
    paddingHorizontal: Spacing.two,
    gap: Spacing.one,
  },
  brandText: {
    marginRight: 'auto',
  },
  pressed: {
    opacity: 0.7,
  },
  tabButtonView: {
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
  },
  tabButtonViewCompact: {
    paddingHorizontal: Spacing.one,
  },
  brandAccent: {
    width: 5,
    height: 5,
    borderRadius: 3,
    marginLeft: 3,
  },
});