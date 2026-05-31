import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import ReactNativeBiometrics, { BiometryTypes } from 'react-native-biometrics';

const rnBiometrics = new ReactNativeBiometrics({
  allowDeviceCredentials: true, // Fallback PIN/mot de passe autorisé
});

type BiometricType = 'FaceID' | 'TouchID' | 'Biometrics' | 'none';

interface AuthState {
  isAvailable: boolean;
  biometricType: BiometricType;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export default function BiometricAuthScreen() {
  const [authState, setAuthState] = useState<AuthState>({
    isAvailable: false,
    biometricType: 'none',
    isAuthenticated: false,
    isLoading: true,
  });

  useEffect(() => {
    checkBiometrics();
  }, []);

  const checkBiometrics = async () => {
    try {
      const { available, biometryType, error } = await rnBiometrics.isSensorAvailable();

      if (error) console.warn('Biometrics check error:', error);

      setAuthState(prev => ({
        ...prev,
        isAvailable: available,
        biometricType: (biometryType as BiometricType) ?? 'none',
        isLoading: false,
      }));
    } catch (err) {
      console.error('Erreur capteur biométrique :', err);
      setAuthState(prev => ({ ...prev, isLoading: false }));
    }
  };

  const authenticate = useCallback(async () => {
    if (!authState.isAvailable) {
      Alert.alert('Non disponible', 'Aucun capteur biométrique trouvé sur cet appareil.');
      return;
    }

    setAuthState(prev => ({ ...prev, isLoading: true }));

    try {
      const { success, error } = await rnBiometrics.simplePrompt({
        promptMessage: getPromptMessage(),
        cancelButtonText: 'Annuler',
        fallbackPromptMessage: 'Utiliser le mot de passe',
      });

      if (success) {
        setAuthState(prev => ({ ...prev, isAuthenticated: true, isLoading: false }));
        Alert.alert('✅ Authentifié', 'Bienvenue ! Accès accordé.');
      } else {
        setAuthState(prev => ({ ...prev, isLoading: false }));
        handleFailure(error);
      }
    } catch (err) {
      console.error('Erreur authentification :', err);
      setAuthState(prev => ({ ...prev, isLoading: false }));
      Alert.alert('Erreur', 'Une erreur inattendue est survenue.');
    }
  }, [authState.isAvailable, authState.biometricType]);

  const getPromptMessage = (): string => {
    switch (authState.biometricType) {
      case 'FaceID':
        return 'Regardez votre écran pour vous identifier via Face ID';
      case 'TouchID':
        return 'Posez votre doigt sur le bouton Home';
      case 'Biometrics':
        return 'Posez votre doigt sur le capteur';
      default:
        return 'Authentification biométrique';
    }
  };

  const handleFailure = (error?: string) => {
    if (!error || error === 'User cancellation') return; // Annulation silencieuse
    Alert.alert('Échec', 'Authentification échouée. Réessayez.');
  };

  const getBiometricLabel = (): string => {
    switch (authState.biometricType) {
      case 'FaceID':    return 'Face ID';
      case 'TouchID':   return 'Touch ID';
      case 'Biometrics':return 'Empreinte digitale';
      default:          return 'Biométrie';
    }
  };

  const getBiometricIcon = (): string => {
    switch (authState.biometricType) {
      case 'FaceID':    return '🪪';
      case 'TouchID':
      case 'Biometrics':return '👆';
      default:          return '🔒';
    }
  };

  if (authState.isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#534AB7" />
        <Text style={styles.loadingText}>Vérification en cours...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>
        <Text style={styles.icon}>{getBiometricIcon()}</Text>
      </View>

      <Text style={styles.title}>Vérification biométrique</Text>
      <Text style={styles.subtitle}>Authentifiez-vous pour accéder à l'application</Text>

      {/* Statuts */}
      <View style={styles.statusContainer}>
        <StatusRow label="Capteur disponible"    active={authState.isAvailable} />
        <StatusRow label={getBiometricLabel()}   active={authState.biometricType !== 'none'} />
        <StatusRow label="Authentifié"           active={authState.isAuthenticated} />
      </View>

      {/* Type détecté */}
      {authState.biometricType !== 'none' && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {Platform.OS === 'ios' ? '🍎 iOS' : '🤖 Android'} · {getBiometricLabel()} détecté
          </Text>
        </View>
      )}

      {/* Bouton principal */}
      <TouchableOpacity
        style={[styles.authButton, !authState.isAvailable && styles.disabledButton]}
        onPress={authenticate}
        disabled={!authState.isAvailable || authState.isLoading}
        accessibilityRole="button"
        accessibilityLabel={`Se connecter avec ${getBiometricLabel()}`}
      >
        <Text style={styles.authButtonText}>
          Se connecter avec {getBiometricLabel()}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => Alert.alert('Mot de passe', 'Redirection vers la saisie du mot de passe')}
      >
        <Text style={styles.fallbackText}>Utiliser le mot de passe</Text>
      </TouchableOpacity>
    </View>
  );
}

function StatusRow({ label, active }: { label: string; active: boolean }) {
  return (
    <View style={styles.statusRow}>
      <Text style={[styles.statusDot, active ? styles.dotActive : styles.dotInactive]}>
        {active ? '●' : '○'}
      </Text>
      <Text style={[styles.statusLabel, !active && styles.statusLabelInactive]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f12',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  centered: {
    flex: 1,
    backgroundColor: '#0f0f12',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: '#888',
    fontSize: 14,
    marginTop: 12,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#252530',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  icon: { fontSize: 38 },
  title: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '500',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    color: '#888',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 32,
  },
  statusContainer: {
    width: '100%',
    backgroundColor: '#1a1a22',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    gap: 10,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  statusDot: { fontSize: 14, width: 18, textAlign: 'center' },
  dotActive: { color: '#1D9E75' },
  dotInactive: { color: '#444' },
  statusLabel: { color: '#ccc', fontSize: 14 },
  statusLabelInactive: { color: '#555' },
  badge: {
    backgroundColor: '#252530',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginBottom: 28,
    borderWidth: 0.5,
    borderColor: '#534AB7',
  },
  badgeText: { color: '#AFA9EC', fontSize: 12 },
  authButton: {
    width: '100%',
    backgroundColor: '#534AB7',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  disabledButton: { backgroundColor: '#333', opacity: 0.6 },
  authButtonText: { color: '#fff', fontSize: 15, fontWeight: '500' },
  fallbackText: { color: '#555', fontSize: 13 },
});