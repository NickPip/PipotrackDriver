import React, {useCallback, useEffect, useState} from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Switch,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import {useAuth} from '../auth';
import {fetchLoads, UnauthorizedError, DriverLoad} from '../api';
import {
  startBackgroundTracking,
  stopBackgroundTracking,
  isTrackingActive,
} from '../locationTask';

function formatDate(iso: string): string {
  const d = new Date(iso);
  return isNaN(d.getTime())
    ? iso
    : d.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
}

export default function HomeScreen() {
  const {token, driverName, signOut} = useAuth();
  const [loads, setLoads] = useState<DriverLoad[]>([]);
  const [loading, setLoading] = useState(true);
  const [tracking, setTracking] = useState(false);

  const handleUnauthorized = useCallback(() => {
    Alert.alert('Session expired', 'Please sign in again.');
    stopBackgroundTracking().catch(() => {});
    signOut();
  }, [signOut]);

  const loadOffers = useCallback(async () => {
    if (!token) {
      return;
    }
    try {
      setLoads(await fetchLoads(token));
    } catch (e) {
      if (e instanceof UnauthorizedError) {
        handleUnauthorized();
      }
    } finally {
      setLoading(false);
    }
  }, [token, handleUnauthorized]);

  useEffect(() => {
    loadOffers();
  }, [loadOffers]);

  // Reflect actual OS-level tracking state on mount so the toggle survives
  // app relaunches (the background service may already be running).
  useEffect(() => {
    isTrackingActive().then(setTracking).catch(() => {});
  }, []);

  const toggleTracking = useCallback(async (on: boolean) => {
    if (on) {
      try {
        await startBackgroundTracking();
        setTracking(true);
      } catch (e: any) {
        setTracking(false);
        Alert.alert(
          'Cannot start tracking',
          e?.message ?? 'Location permission is required.',
        );
      }
    } else {
      try {
        await stopBackgroundTracking();
      } finally {
        setTracking(false);
      }
    }
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.hello}>Hi, {driverName ?? 'Driver'}</Text>
          <Text style={styles.sub}>
            {tracking
              ? 'Tracking on · sharing in background'
              : 'Tracking off'}
          </Text>
        </View>
        <TouchableOpacity onPress={signOut}>
          <Text style={styles.signOut}>Sign out</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.trackRow}>
        <Text style={styles.trackLabel}>Share my location</Text>
        <Switch value={tracking} onValueChange={toggleTracking} />
      </View>

      <Text style={styles.sectionTitle}>Your loads</Text>
      <FlatList
        data={loads}
        keyExtractor={item => item.id}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={loadOffers} />
        }
        ListEmptyComponent={
          loading ? null : (
            <Text style={styles.empty}>No load offers right now.</Text>
          )
        }
        renderItem={({item}) => (
          <View style={styles.card}>
            <View style={styles.cardTop}>
              <Text style={styles.loadNo}>
                #{item.brokerReference ?? item.loadNumber}
              </Text>
              <Text style={styles.badge}>
                {item.bidStatus === 'pending' ? 'Bid sent' : 'New'}
              </Text>
            </View>
            <Text style={styles.route}>
              {item.pickupAddress} → {item.deliveryAddress}
            </Text>
            <Text style={styles.meta}>
              Pickup {formatDate(item.pickupDate)} ·{' '}
              {item.miles ? `${item.miles} mi` : 'mi N/A'}
              {item.rate ? ` · $${item.rate}` : ''}
            </Text>
          </View>
        )}
        contentContainerStyle={loads.length === 0 && styles.flexGrow}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f7f7f8', paddingTop: 8},
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  hello: {fontSize: 20, fontWeight: '700', color: '#0b0b0c'},
  sub: {fontSize: 12, color: '#6b7280', marginTop: 2},
  signOut: {fontSize: 14, color: '#dc2626', fontWeight: '500'},
  trackRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#eee',
  },
  trackLabel: {fontSize: 15, fontWeight: '500', color: '#0b0b0c'},
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 20,
    marginBottom: 8,
    marginHorizontal: 20,
  },
  card: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginBottom: 10,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#eee',
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  loadNo: {fontSize: 15, fontWeight: '700', color: '#0b0b0c'},
  badge: {fontSize: 12, color: '#2563eb', fontWeight: '600'},
  route: {fontSize: 14, color: '#0b0b0c', marginBottom: 4},
  meta: {fontSize: 12, color: '#6b7280'},
  empty: {textAlign: 'center', color: '#9ca3af', marginTop: 40},
  flexGrow: {flexGrow: 1},
});
