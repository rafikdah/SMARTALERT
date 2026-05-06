import React, { useEffect, useRef } from 'react';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { NavigationContainer, NavigationContainerRef } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import LoginScreen from './screens/LoginScreen';
import CreateAlertScreen from './screens/CreateAlertScreen';
import MaintenanceTechScreen from './screens/MaintenanceTechScreen';
import AlertDetailScreen from './screens/AlertDetailScreen';
import InterventionDetailsScreen from './screens/InterventionDetailsScreen';
import QualityValidationScreen from './screens/QualityTechScreen';
import QualityValidationDetailScreen from './screens/QualityValidationDetailScreen';
import ManagerMaintenanceScreen from './screens/ManagerMaintenanceScreen';
import QualityManagerScreen from './screens/QualityManagerScreen';
import ProductionManagerScreen from './screens/ProductionManagerScreen';
import TeamLeaderScreen from './screens/TeamLeaderScreen';
import MachinesScreen from './screens/MachinesScreen';
import ManageUsersScreen from './screens/ManageUsersScreen';
import PlantManagerScreen from './screens/PlantManagerScreen';
import MaintenanceAlertsScreen from './screens/MaintenanceAlertsScreen';
const Stack = createStackNavigator();

// Route mapping: notification type → screen name
const NOTIFICATION_ROUTES: Record<string, string> = {
  NEW_ALERT:             'MaintenanceTech',
  ALERT_ACCEPTED:        'CreateAlert',
  ALERT_IN_PROGRESS:     'CreateAlert',
  AWAITING_VALIDATION:   'QualityTech',
  BEING_VALIDATED:       'InterventionDetails',
  ALERT_CLOSED:          'Login',
  ALERT_REJECTED:        'InterventionDetails',
  ESCALADE_TEAM_LEADER:  'TeamLeader',
  ESCALADE_MAINTENANCE_MGR: 'ManagerMaintenance',
  ESCALADE_LATE:         'ManagerMaintenance',
  ESCALADE_CRITICAL:     'PlantManager',
};

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export default function App() {
  const navigationRef = useRef<NavigationContainerRef<any>>(null);

  useEffect(() => {
    if (Platform.OS === 'android') {
      Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#1E3A5F',
      }).catch((error) => {
        console.log('Notification channel error:', error);
      });
    }

    const receivedSubscription = Notifications.addNotificationReceivedListener(
      (notification) => {
        console.log('Notification received:', notification.request.content.data);
      },
    );

    const responseSubscription =
      Notifications.addNotificationResponseReceivedListener((response) => {
        const data = response.notification.request.content.data as any;
        console.log('Notification opened:', data);
        const screen = NOTIFICATION_ROUTES[data?.type];
        if (screen && navigationRef.current?.isReady()) {
          navigationRef.current.navigate(screen as never);
        }
      });

    return () => {
      receivedSubscription.remove();
      responseSubscription.remove();
    };
  }, []);

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator
        initialRouteName="Login"
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name="Login" component={LoginScreen} />
        {/* Add more screens here later */}
        <Stack.Screen name="CreateAlert" component={CreateAlertScreen} />
        <Stack.Screen name="MaintenanceTech" component={MaintenanceTechScreen} />
        <Stack.Screen name="AlertDetail" component={AlertDetailScreen} />
        <Stack.Screen name='InterventionDetails' component={InterventionDetailsScreen} />
        <Stack.Screen name='QualityTech' component={QualityValidationScreen} />
        <Stack.Screen name='QualityValidationDetailScreen' component={QualityValidationDetailScreen} />
        <Stack.Screen name="ManagerMaintenance" component={ManagerMaintenanceScreen} />
        <Stack.Screen name="QualityManager" component={QualityManagerScreen} />
        <Stack.Screen name="ProductionManager" component={ProductionManagerScreen} />
        <Stack.Screen name="TeamLeader" component={TeamLeaderScreen} />
        <Stack.Screen name="MaintenanceAlertsScreen" component={MaintenanceAlertsScreen} />
        <Stack.Screen name="MachinesScreen" component={MachinesScreen} />
        <Stack.Screen name="ManageUsers" component={ManageUsersScreen} />
        <Stack.Screen name="PlantManager" component={PlantManagerScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}