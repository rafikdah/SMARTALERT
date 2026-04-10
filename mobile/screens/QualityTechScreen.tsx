import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator, Alert, RefreshControl, Platform
} from 'react-native';
import axios from 'axios';

const API_URL = 'http://10.245.23.9:3000';

export default function QualityTechScreen({ route, navigation }: any) {
  const { user, token } = route.params;

  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [accepting, setAccepting] = useState<number | null>(null);

  useEffect(() => {
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchAlerts = async () => {
    try {
      const response = await axios.get(`${API_URL}/alerts?statut=AWAITING_VALIDATION`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const filtered = response.data.filter(
        (a: any) =>
          a.shift === user.shift &&
          a.departementId === user.departementId
      );
      setAlerts(filtered);
    } catch (error) {
      Alert.alert('Error', 'Cannot load alerts for validation');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleAccept = async (alerte: any) => {
    setAccepting(alerte.id);
  
    try {
      // Appel du backend pour accepter l'alerte
      await axios.post(
        `${API_URL}/alerts/${alerte.id}/accept-validation`,
        { validateurId: user.id },
        { headers: { Authorization: `Bearer ${token}` } }
      );
  
      // 🚀 Navigation vers le détail de validation
      navigation.navigate('QualityValidationDetailScreen', {
        alerte,
        token,
        user,
      });
  
      // Actualise la liste après mise à jour
      fetchAlerts();
  
    } catch (error: any) {
      Alert.alert('Error', error?.response?.data?.message || 'Failed to accept alert');
    } finally {
      setAccepting(null);
    }
  };
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.headerIcon}><Text style={styles.headerIconText}>✔️</Text></View>
          <Text style={styles.headerTitle}>Quality Validation</Text>
        </View>
        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={() => navigation.replace('Login')}
        >
          <Text style={styles.logoutText}>⎋</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); fetchAlerts(); }}
            colors={['#1E3A5F']}
          />
        }
      >
        {alerts.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>✅</Text>
            <Text style={styles.emptyText}>No alerts to validate</Text>
          </View>
        ) : (
          alerts.map((alerte) => (
            <View key={alerte.id} style={styles.alertCard}>
              <Text style={styles.alertId}>ALT{String(alerte.id).padStart(3,'0')}</Text>
              <Text style={styles.machineName}>{alerte.machine?.nom || 'Unknown Machine'}</Text>
              <Text style={styles.alertDescription} numberOfLines={2}>{alerte.description}</Text>
              <View style={styles.alertCardFooter}>
                <Text style={styles.alertTime}>By: {alerte.createur?.nom} {alerte.createur?.prenom}</Text>
              </View>

              {/* Accept Button */}
              <TouchableOpacity
                style={[styles.acceptButton, accepting === alerte.id && styles.disabledButton]}
                onPress={() => handleAccept(alerte)}
                disabled={accepting === alerte.id}
              >
                {accepting === alerte.id ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.buttonText}>Accept</Text>
                )}
              </TouchableOpacity>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container:          { flex: 1, backgroundColor: '#F2F4F7' },
  loadingContainer:   { flex:1, alignItems:'center', justifyContent:'center', backgroundColor:'#F2F4F7' },
  loadingText:        { marginTop:12, color:'#888888', fontSize:14 },
  header:             { flexDirection:'row', justifyContent:'space-between', alignItems:'center', paddingHorizontal:20, paddingTop: Platform.OS==='ios'?50:40, paddingBottom:16, backgroundColor:'#FFFFFF', borderBottomWidth:1, borderBottomColor:'#EEEEEE' },
  headerLeft:         { flexDirection:'row', alignItems:'center' },
  headerIcon:         { width:32, height:32, borderRadius:8, backgroundColor:'#1E3A5F', alignItems:'center', justifyContent:'center', marginRight:10 },
  headerIconText:     { fontSize:16 },
  headerTitle:        { fontSize:18, fontWeight:'700', color:'#1A1A1A' },
  logoutBtn:          { width:36, height:36, borderRadius:8, backgroundColor:'#F0F4FA', alignItems:'center', justifyContent:'center' },
  logoutText:         { fontSize:18, color:'#1E3A5F' },
  scrollContent:      { padding:20, paddingBottom:40 },
  emptyCard:          { backgroundColor:'#FFFFFF', borderRadius:12, padding:32, alignItems:'center', elevation:1 },
  emptyIcon:          { fontSize:36, marginBottom:8 },
  emptyText:          { fontSize:16, fontWeight:'600', color:'#333333' },
  alertCard:          { backgroundColor:'#FFFFFF', borderRadius:12, padding:16, marginBottom:12, elevation:2 },
  alertId:            { fontSize:14, fontWeight:'700', color:'#1E3A5F', marginBottom:4 },
  machineName:        { fontSize:13, fontWeight:'600', color:'#444444', marginBottom:6 },
  alertDescription:   { fontSize:13, color:'#666666', lineHeight:20, marginBottom:10 },
  alertCardFooter:    { flexDirection:'row', justifyContent:'space-between', marginBottom:12 },
  alertTime:          { fontSize:11, color:'#AAAAAA' },
  acceptButton:       { height:40, backgroundColor:'#2563EB', borderRadius:10, alignItems:'center', justifyContent:'center' },
  disabledButton:     { backgroundColor:'#AAAAAA' },
  buttonText:         { color:'#FFFFFF', fontWeight:'700', fontSize:14 },
});