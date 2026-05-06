import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  TextInput,
  Modal,
} from 'react-native';
import axios from 'axios';
import { API_URL } from '../config/api';

export default function MachinesScreen({ navigation, route }: any) {
  const { token } = route.params || {};
  const [machines, setMachines] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [departments, setDepartments] = useState<Array<{ id: number; nom: string }>>([]);
  const [selectedDepartment, setSelectedDepartment] = useState('All Departments');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newMachineName, setNewMachineName] = useState('');
  const [newMachineDepartmentId, setNewMachineDepartmentId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [filterDepartments, setFilterDepartments] = useState<string[]>(['All Departments']);

  const fetchMachines = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_URL}/machines`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const machineData = (response.data || []) as any[];
      setMachines(machineData);

      const uniqueDepartments = Array.from(
        new Set(
          machineData
            .map((machine) => machine.departement?.nom)
            .filter(Boolean) as string[],
        ),
      );
      setFilterDepartments(['All Departments', ...uniqueDepartments]);
    } catch (error) {
      console.error('Error fetching machines', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMachines();
    fetchDepartments();
  }, []);

  const fetchDepartments = async () => {
    try {
      const response = await axios.get(`${API_URL}/settings/departements`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setDepartments(response.data || []);
    } catch (error) {
      console.error('Error fetching departments', error);
    }
  };

  const createMachine = async () => {
    if (!newMachineName.trim() || newMachineDepartmentId == null) {
      return;
    }

    setSubmitting(true);
    try {
      await axios.post(
        `${API_URL}/machines`,
        {
          nom: newMachineName.trim(),
          departementId: newMachineDepartmentId,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      setShowCreateModal(false);
      setNewMachineName('');
      setNewMachineDepartmentId(null);
      fetchMachines();
    } catch (error) {
      console.error('Error creating machine', error);
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusLabel = (etat: string) => {
    if (etat?.toLowerCase().includes('maintenance')) return 'Maintenance';
    if (etat?.toLowerCase().includes('warning')) return 'Warning';
    if (etat?.toLowerCase().includes('down')) return 'Down';
    return 'Operational';
  };

  const renderMachine = ({ item }: { item: any }) => (
    <View style={styles.machineCard}>
      <View style={styles.machineHeader}>
        <Text style={styles.machineName}>{item.nom || 'Machine'}</Text>
        <View style={[styles.statusBadge, getStatusLabel(item.etat) === 'Operational' ? styles.statusOperational : getStatusLabel(item.etat) === 'Warning' ? styles.statusWarning : getStatusLabel(item.etat) === 'Down' ? styles.statusDown : styles.statusMaintenance]}>
          <Text style={styles.statusText}>{getStatusLabel(item.etat)}</Text>
        </View>
      </View>
      <Text style={styles.machineMeta}>Department: {item.departement?.nom || 'N/A'}</Text>
      <Text style={styles.machineMeta}>Status: {item.etat || 'Unknown'}</Text>
    </View>
  );

  const filteredMachines = selectedDepartment === 'All Departments'
    ? machines
    : machines.filter(
        (machine) => machine.departement?.nom === selectedDepartment,
      );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Machines</Text>
        <TouchableOpacity style={styles.addButton} onPress={() => setShowCreateModal(true)}>
          <Text style={styles.addButtonText}>Add</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator size="large" color="#1E3A5F" />
        ) : (
          <>
            <View style={styles.filterRow}>
              {filterDepartments.map((department) => (
                <TouchableOpacity
                  key={department}
                  style={[
                    styles.filterButton,
                    selectedDepartment === department && styles.filterButtonActive,
                  ]}
                  onPress={() => setSelectedDepartment(department)}
                >
                  <Text
                    style={[
                      styles.filterButtonText,
                      selectedDepartment === department && styles.filterButtonTextActive,
                    ]}
                  >
                    {department}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <FlatList
              data={filteredMachines}
              keyExtractor={(item) => String(item.id)}
              renderItem={renderMachine}
              contentContainerStyle={styles.list}
              ListEmptyComponent={<Text style={styles.emptyText}>No machines found.</Text>}
            />
          </>
        )}
      </View>

      <Modal visible={showCreateModal} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Create Machine</Text>
            <TextInput
              value={newMachineName}
              onChangeText={setNewMachineName}
              placeholder="Machine name"
              style={styles.input}
            />
            <Text style={styles.labelSmall}>Department</Text>
            <View style={styles.departmentOptions}>
              {departments
                .filter((department) => department.nom !== 'All Departments')
                .map((department) => (
                  <TouchableOpacity
                    key={department.id}
                    style={[
                      styles.departmentButton,
                      newMachineDepartmentId === department.id && styles.departmentButtonActive,
                    ]}
                    onPress={() => setNewMachineDepartmentId(department.id)}
                  >
                    <Text
                      style={[
                        styles.departmentButtonText,
                        newMachineDepartmentId === department.id && styles.departmentButtonTextActive,
                      ]}
                    >
                      {department.nom}
                    </Text>
                  </TouchableOpacity>
              ))}
            </View>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalCancelButton]}
                onPress={() => {
                  setShowCreateModal(false);
                  setNewMachineName('');
                  setNewMachineDepartmentId(null);
                }}
              >
                <Text style={styles.modalButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalSaveButton]}
                onPress={createMachine}
                disabled={submitting || !newMachineName.trim() || newMachineDepartmentId == null}
              >
                <Text style={[styles.modalButtonText, styles.modalSaveText]}>
                  {submitting ? 'Saving...' : 'Save'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2F4F7' },
  header: {
    paddingTop: Platform.OS === 'ios' ? 50 : 40,
    paddingBottom: 20,
    paddingHorizontal: 20,
    backgroundColor: '#FFF',
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: 16,
  },
  backText: {
    color: '#1E3A5F',
    fontWeight: '700',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  list: {
    paddingBottom: 20,
  },
  machineCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 1,
  },
  machineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  machineName: {
    fontSize: 16,
    fontWeight: '700',
  },
  statusBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#fff',
  },
  statusOperational: {
    backgroundColor: '#28A745',
  },
  statusWarning: {
    backgroundColor: '#FFC107',
  },
  statusDown: {
    backgroundColor: '#DC3545',
  },
  statusMaintenance: {
    backgroundColor: '#0D6EFD',
  },
  machineMeta: {
    fontSize: 12,
    color: '#777',
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 32,
    color: '#777',
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  filterButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: '#F2F4F7',
    marginRight: 8,
    marginBottom: 8,
  },
  filterButtonActive: {
    backgroundColor: '#1E3A5F',
  },
  filterButtonText: {
    fontSize: 12,
    color: '#1E3A5F',
    fontWeight: '600',
  },
  filterButtonTextActive: {
    color: '#FFF',
  },
  addButton: {
    marginLeft: 'auto',
    backgroundColor: '#1E3A5F',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  addButtonText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 12,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
  },
  input: {
    backgroundColor: '#F2F4F7',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  labelSmall: {
    marginBottom: 8,
    color: '#777',
    fontWeight: '700',
  },
  departmentOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
  },
  departmentButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: '#F2F4F7',
    marginRight: 8,
    marginBottom: 8,
  },
  departmentButtonActive: {
    backgroundColor: '#1E3A5F',
  },
  departmentButtonText: {
    color: '#1E3A5F',
    fontWeight: '600',
  },
  departmentButtonTextActive: {
    color: '#FFF',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalButton: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginHorizontal: 4,
  },
  modalCancelButton: {
    backgroundColor: '#F2F4F7',
  },
  modalSaveButton: {
    backgroundColor: '#1E3A5F',
  },
  modalButtonText: {
    fontWeight: '700',
    color: '#1E3A5F',
  },
  modalSaveText: {
    color: '#FFF',
  },
});