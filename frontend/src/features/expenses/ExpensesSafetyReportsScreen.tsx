import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator, Pressable, SafeAreaView, ScrollView,
  StyleSheet, Text, TextInput, View,
} from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { requireVerifiedStudentToken } from '@/services/authToken';
import { apiRequest, ApiError } from '@/services/api';
import { BrandColors } from '@/constants/theme';

type MonthlyExpense = { month: string; total_amount: number; payment_count: number };
type SafetyReport = {
  id: number; reporter_role: string; category: string; description: string;
  listing_id: number | null; status: string; created_at: string;
};

const C = {
  bg: BrandColors.cream, card: BrandColors.card, copper: BrandColors.copper,
  blue: BrandColors.blue, red: BrandColors.emergency, ink: '#2B2925',
  muted: BrandColors.muted, border: BrandColors.border,
};

const money = (amount: number) => `Rs. ${Number(amount || 0).toLocaleString('en-PK', { maximumFractionDigits: 2 })}`;

export default function ExpensesSafetyReportsScreen() {
  const auth = useAuth();
  const [expenses, setExpenses] = useState<MonthlyExpense[]>([]);
  const [reports, setReports] = useState<SafetyReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [category, setCategory] = useState('General safety concern');
  const [description, setDescription] = useState('');
  const [listingId, setListingId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    if (auth.isLoading) return;
    if (!auth.isConfigured || !auth.user || !auth.isEmailVerified) {
      setLoading(false); setError('Sign in with your verified student email to view expenses and safety reports.'); return;
    }
    setLoading(true); setError('');
    try {
      const token = await requireVerifiedStudentToken(auth);
      const [expenseRows, reportRows] = await Promise.all([
        apiRequest<MonthlyExpense[]>('/passenger/payments/expenses/monthly', { authToken: token, requiresAuth: true }),
        apiRequest<SafetyReport[]>('/api/safety/reports/passenger', { authToken: token, requiresAuth: true }),
      ]);
      setExpenses(expenseRows); setReports(reportRows);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Unable to load your dashboard.');
    } finally { setLoading(false); }
  }, [auth]);

  useEffect(() => { void load(); }, [load]);

  const total = useMemo(() => expenses.reduce((sum, row) => sum + Number(row.total_amount || 0), 0), [expenses]);
  const reportCount = reports.length;

  const submitReport = async () => {
    if (description.trim().length < 10) { setNotice('Please provide at least 10 characters describing the concern.'); return; }
    if (listingId.trim() && (!/^\\d+$/.test(listingId.trim()) || Number(listingId) <= 0)) { setNotice('Ride listing ID must be a positive number.'); return; }
    setSubmitting(true); setNotice('');
    try {
      const token = await requireVerifiedStudentToken(auth);
      const payload: {category:string; description:string; listing_id?:number} = {
        category: category.trim(), description: description.trim(),
      };
      if (listingId.trim()) payload.listing_id = Number(listingId);
      await apiRequest<SafetyReport>('/api/safety/reports/passenger', {
        method: 'POST', body: payload, authToken: token, requiresAuth: true,
      });
      setDescription(''); setListingId('');
      setNotice('Your safety report was submitted successfully.');
      await load();
    } catch (e) {
      setNotice(e instanceof ApiError ? e.message : 'Could not submit the report.');
    } finally { setSubmitting(false); }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.brand}>FAST RIDEMATCH</Text>
        <Text style={styles.title}>Expenses & Safety</Text>
        <Text style={styles.subtitle}>Your monthly ride spending and personal safety records.</Text>

        <View style={styles.hero}>
          <Text style={styles.heroEyebrow}>YOUR MONTHLY OVERVIEW</Text>
          <Text style={styles.heroAmount}>{money(total)}</Text>
          <Text style={styles.heroCaption}>Total recorded ride expenses</Text>
          <View style={styles.heroStats}>
            <View style={styles.heroStat}><Text style={styles.heroStatValue}>{expenses.length}</Text><Text style={styles.heroStatLabel}>MONTHS</Text></View>
            <View style={styles.heroStat}><Text style={styles.heroStatValue}>{reportCount}</Text><Text style={styles.heroStatLabel}>SAFETY REPORTS</Text></View>
          </View>
        </View>

        <View style={styles.sectionHead}>
          <View><Text style={styles.sectionTitle}>Monthly expenses</Text><Text style={styles.sectionSub}>Based on your payment records</Text></View>
          <Pressable onPress={() => void load()} style={styles.refresh}><Text style={styles.refreshText}>Refresh</Text></Pressable>
        </View>

        {loading ? <View style={styles.state}><ActivityIndicator color={C.copper} /><Text style={styles.stateText}>Loading your records…</Text></View>
        : error ? <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text><Pressable onPress={() => void load()} style={styles.primary}><Text style={styles.primaryText}>Try again</Text></Pressable></View>
        : expenses.length === 0 ? <View style={styles.state}><Text style={styles.emptyIcon}>🧾</Text><Text style={styles.stateTitle}>No expenses recorded yet</Text><Text style={styles.stateText}>Monthly totals will appear here when payment records are created.</Text></View>
        : expenses.map((row) => (
          <View key={row.month} style={styles.expenseCard}>
            <View style={styles.expenseTop}><Text style={styles.month}>{row.month}</Text><Text style={styles.count}>{row.payment_count} {row.payment_count === 1 ? 'payment' : 'payments'}</Text></View>
            <Text style={styles.amount}>{money(row.total_amount)}</Text>
            <View style={styles.track}><View style={[styles.trackFill, { width: `${total > 0 ? Math.max(4, Math.min(100, row.total_amount / Math.max(...expenses.map(x => x.total_amount), 1) * 100)) : 0}%` }]} /></View>
          </View>
        ))}

        <View style={styles.sectionHead}><View><Text style={styles.sectionTitle}>Safety reports</Text><Text style={styles.sectionSub}>Submit a concern and review your reports</Text></View></View>
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>Report a safety concern</Text>
          <Text style={styles.label}>CATEGORY</Text>
          <TextInput value={category} onChangeText={setCategory} style={styles.input} placeholder="e.g. Unsafe driving" placeholderTextColor={C.muted} />
          <Text style={styles.label}>RIDE LISTING ID (OPTIONAL)</Text>
          <TextInput value={listingId} onChangeText={setListingId} style={styles.input} keyboardType="number-pad" placeholder="Enter ride ID if relevant" placeholderTextColor={C.muted} />
          <Text style={styles.label}>DESCRIPTION</Text>
          <TextInput value={description} onChangeText={setDescription} style={[styles.input, styles.multiline]} multiline textAlignVertical="top" placeholder="Describe what happened (at least 10 characters)" placeholderTextColor={C.muted} maxLength={2000} />
          <Text style={styles.counter}>{description.length}/2000</Text>
          {notice ? <Text style={notice.includes('successfully') ? styles.successText : styles.errorText}>{notice}</Text> : null}
          <Pressable disabled={submitting} onPress={() => void submitReport()} style={[styles.primary, submitting && styles.disabled]}>
            {submitting ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>Submit safety report</Text>}
          </Pressable>
        </View>

        <Text style={styles.sectionTitle}>Your report history</Text>
        {reports.length === 0 && !loading ? <View style={styles.state}><Text style={styles.stateText}>You have not submitted any safety reports yet.</Text></View> : reports.map(report => (
          <View key={report.id} style={styles.reportCard}>
            <View style={styles.reportTop}><Text style={styles.reportCategory}>{report.category}</Text><Text style={styles.reportStatus}>{report.status.toUpperCase()}</Text></View>
            <Text style={styles.reportDescription}>{report.description}</Text>
            <Text style={styles.reportMeta}>Report #{report.id} · {new Date(report.created_at).toLocaleDateString()}</Text>
            {report.listing_id ? <Text style={styles.reportMeta}>Ride listing #{report.listing_id}</Text> : null}
          </View>
        ))}
        <View style={styles.disclaimer}><Text style={styles.disclaimerText}>If you are in immediate danger, contact local emergency services. This report form is not an emergency-response service.</Text></View>
        <Text style={styles.footer}>Ride responsibly. Your safety matters.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:{flex:1,backgroundColor:C.bg},
  content:{padding:22,paddingTop:20,paddingBottom:48,width:'100%',maxWidth:720,alignSelf:'center'},
  brand:{fontSize:10,fontWeight:'900',letterSpacing:2,color:C.muted},
  title:{fontSize:29,fontWeight:'900',color:C.ink,marginTop:8},
  subtitle:{fontSize:13,color:C.muted,lineHeight:20,marginTop:5,marginBottom:22},
  hero:{backgroundColor:C.copper,borderRadius:23,padding:22,marginBottom:27},
  heroEyebrow:{color:'#FFE9D9',fontSize:10,fontWeight:'900',letterSpacing:1.4},
  heroAmount:{color:'#FFFFFF',fontSize:32,fontWeight:'900',marginTop:12},
  heroCaption:{color:'#FFE9D9',fontSize:12,marginTop:4},
  heroStats:{flexDirection:'row',gap:30,borderTopWidth:1,borderTopColor:'#FFFFFF55',marginTop:20,paddingTop:15},
  heroStat:{flex:1},
  heroStatValue:{color:'#FFFFFF',fontSize:20,fontWeight:'900'},
  heroStatLabel:{color:'#FFE9D9',fontSize:9,fontWeight:'800',letterSpacing:1,marginTop:3},
  sectionHead:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginTop:8,marginBottom:13},
  sectionTitle:{fontSize:20,fontWeight:'900',color:C.ink},
  sectionSub:{fontSize:11,color:C.muted,marginTop:4},
  refresh:{backgroundColor:'#E4E9F6',paddingHorizontal:13,paddingVertical:9,borderRadius:10},
  refreshText:{color:C.blue,fontWeight:'900',fontSize:11},
  expenseCard:{backgroundColor:C.card,borderWidth:1,borderColor:C.border,borderRadius:17,padding:17,marginBottom:11},
  expenseTop:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
  month:{fontSize:14,fontWeight:'800',color:C.ink},
  count:{fontSize:11,color:C.muted},
  amount:{fontSize:23,fontWeight:'900',color:C.copper,marginTop:10},
  track:{height:7,backgroundColor:'#F0E8D3',borderRadius:9,marginTop:12,overflow:'hidden'},
  trackFill:{height:7,backgroundColor:C.blue,borderRadius:9},
  state:{backgroundColor:C.card,borderRadius:17,padding:22,alignItems:'center',borderWidth:1,borderColor:C.border,marginBottom:13},
  stateTitle:{fontSize:16,fontWeight:'800',color:C.ink,marginTop:8},
  stateText:{fontSize:12,color:C.muted,textAlign:'center',lineHeight:18,marginTop:7},
  emptyIcon:{fontSize:28},
  formCard:{backgroundColor:C.card,borderWidth:1,borderColor:C.border,borderRadius:19,padding:18,marginBottom:20},
  formTitle:{fontSize:16,fontWeight:'900',color:C.ink,marginBottom:8},
  label:{fontSize:9,fontWeight:'900',letterSpacing:1,color:C.muted,marginTop:13,marginBottom:6},
  input:{backgroundColor:'#FFFFFF',borderWidth:1,borderColor:C.border,borderRadius:11,padding:12,color:C.ink,fontSize:13,minHeight:45},
  multiline:{minHeight:110},
  counter:{fontSize:10,color:C.muted,textAlign:'right',marginTop:5},
  primary:{backgroundColor:C.copper,borderRadius:12,padding:14,alignItems:'center',marginTop:13},
  primaryText:{color:'#FFFFFF',fontSize:13,fontWeight:'900'},
  disabled:{opacity:0.55},
  errorBox:{backgroundColor:'#F9E7E4',padding:16,borderRadius:14,marginBottom:15},
  errorText:{color:C.red,fontSize:12,lineHeight:18},
  successText:{color:'#276443',fontSize:12,lineHeight:18},
  reportCard:{backgroundColor:C.card,borderWidth:1,borderColor:C.border,borderRadius:16,padding:16,marginBottom:10},
  reportTop:{flexDirection:'row',justifyContent:'space-between',gap:10,alignItems:'center'},
  reportCategory:{fontSize:14,fontWeight:'900',color:C.ink,flex:1},
  reportStatus:{fontSize:9,fontWeight:'900',color:C.blue,letterSpacing:0.8},
  reportDescription:{fontSize:12,color:C.ink,lineHeight:19,marginTop:10},
  reportMeta:{fontSize:10,color:C.muted,marginTop:7},
  disclaimer:{backgroundColor:'#F8E4E0',borderRadius:13,padding:14,marginTop:14},
  disclaimerText:{fontSize:11,lineHeight:17,color:C.red},
  footer:{textAlign:'center',fontSize:11,color:C.muted,marginTop:24},
});
