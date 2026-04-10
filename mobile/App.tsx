import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import LoginScreen from './screens/LoginScreen';
import CreateAlertScreen from './screens/CreateAlertScreen';
import MaintenanceTechScreen from './screens/MaintenanceTechScreen';
import AlertDetailScreen from './screens/AlertDetailScreen';
import InterventionDetailsScreen from './screens/InterventionDetailsScreen';
import QualityValidationScreen from './screens/QualityTechScreen';
import QualityValidationDetailScreen from './screens/QualityValidationDetailScreen';
import ManagerMaintenanceScreen from './screens/ManagerMaintenanceScreen'
const Stack = createStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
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
        <Stack.Screen name='QualityTech' component={QualityValidationScreen}/>
        <Stack.Screen name='QualityValidationDetailScreen' component={QualityValidationDetailScreen}/>
        <Stack.Screen name="ManagerMaintenance" component={ManagerMaintenanceScreen}/>
               </Stack.Navigator>
    </NavigationContainer>
  );
}