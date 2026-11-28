import type { ReactNode } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

export function AuthScreenFrame({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.brandMark}>
          <Text style={styles.brandInitial}>F</Text>
        </View>
        <Text style={styles.brand}>FAST RIDEMATCH</Text>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
        <View style={styles.card}>{children}</View>
        <Text style={styles.footer}>
          Student rides, made simpler and safer.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FAFAF7',
  },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 36,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  brandMark: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: '#F5D76E',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  brandInitial: {
    fontSize: 26,
    fontWeight: '900',
    color: '#28332D',
  },
  brand: {
    color: '#778078',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2,
  },
  title: {
    color: '#28332D',
    fontSize: 30,
    fontWeight: '800',
    marginTop: 9,
  },
  subtitle: {
    color: '#778078',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 7,
    marginBottom: 22,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderColor: '#ECEEE8',
    borderRadius: 22,
    borderWidth: 1,
    padding: 22,
    shadowColor: '#28332D',
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 7 },
    elevation: 2,
  },
  footer: {
    color: '#9AA198',
    fontSize: 12,
    marginTop: 20,
    textAlign: 'center',
  },
});
