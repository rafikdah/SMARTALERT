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
  ScrollView,
  Alert,
} from 'react-native';
import axios from 'axios';
import { API_URL } from '../config/api';

export default function ManageUsersScreen({ navigation, route }: any) {
  const { token, user } = route.params || {};
  const currentUserRole = user?.role;

  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [departments, setDepartments] = useState<any[]>([]);
  const [shifts, setShifts] = useState<any[]>([]);
  const [selectedDepartment, setSelectedDepartment] = useState('All Departments');
  const [filterDepartments, setFilterDepartments] = useState<string[]>(['All Departments']);
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<string>('All Roles');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserMatricule, setNewUserMatricule] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserDepartmentId, setNewUserDepartmentId] = useState<number | null>(null);
  const [newUserShiftId, setNewUserShiftId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editDepartmentId, setEditDepartmentId] = useState<number | null>(null);
  const [editShiftId, setEditShiftId] = useState<number | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const roleFilter = currentUserRole === 'PLANT_MANAGER'
    ? ['PRODUCTION_MANAGER', 'MAINTENANCE_MANAGER', 'QUALITY_MANAGER']
    : currentUserRole === 'MAINTENANCE_MANAGER'
    ? 'MAINTENANCE_TECH'
    : currentUserRole === 'QUALITY_MANAGER'
      ? 'QUALITY_TECH'
      : currentUserRole === 'PRODUCTION_MANAGER'
        ? 'TEAM_LEADER'
        : currentUserRole === 'TEAM_LEADER'
          ? 'OPERATOR'
          : undefined;
  const createRoles = Array.isArray(roleFilter) ? roleFilter : [roleFilter || 'OPERATOR'];
  const [selectedCreateRole, setSelectedCreateRole] = useState(createRoles[0]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [usersRes, departmentsRes, shiftsRes] = await Promise.all([
        axios.get(`${API_URL}/users`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        axios.get(`${API_URL}/settings/departements`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        axios.get(`${API_URL}/settings/shifts`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      const allUsers = usersRes.data || [];
      const filteredUsers = Array.isArray(roleFilter)
        ? allUsers.filter((item: any) => roleFilter.includes(item.role))
        : roleFilter
        ? allUsers.filter((item: any) => {
            if (item.role !== roleFilter) return false;
            if (currentUserRole === 'TEAM_LEADER') {
              return item.departementId === user?.departementId;
            }
            return true;
          })
        : allUsers;
      setUsers(filteredUsers);

      const departmentList = departmentsRes.data || [];
      setDepartments(departmentList);
      setFilterDepartments(['All Departments', ...departmentList.map((item: any) => item.nom)]);

      setShifts(shiftsRes.data || []);
    } catch (error) {
      console.error('Error loading users data', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = users.filter((userItem) => {
    const deptMatch = selectedDepartment === 'All Departments' || userItem.departement?.nom === selectedDepartment;
    const roleMatch = selectedRoleFilter === 'All Roles' || userItem.role === selectedRoleFilter;
    return deptMatch && roleMatch;
  });

  const handleCreateUser = async () => {
    if (!newUserName || !newUserEmail || !newUserMatricule || !newUserPassword || newUserDepartmentId == null || newUserShiftId == null) {
      return;
    }
    const nameParts = newUserName.trim().split(' ');
    const prenomValue = nameParts.length > 1 ? nameParts.shift() || newUserName : newUserName;
    const nomValue = nameParts.length ? nameParts.join(' ') : newUserName;

    setSubmitting(true);
    try {
      await axios.post(
        `${API_URL}/users`,
        {
          nom: nomValue,
          prenom: prenomValue,
          email: newUserEmail,
          matricule: newUserMatricule,
          password: newUserPassword,
          role: selectedCreateRole,
          departementId: newUserDepartmentId,
          shiftId: newUserShiftId,
        },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setShowCreateModal(false);
      resetCreateForm();
      fetchData();
    } catch (error) {
      console.error('Error creating user', error);
    } finally {
      setSubmitting(false);
    }
  };

  const resetCreateForm = () => {
    setNewUserName('');
    setNewUserEmail('');
    setNewUserMatricule('');
    setNewUserPassword('');
    setNewUserDepartmentId(null);
    setNewUserShiftId(null);
  };

  const openEditModal = (userItem: any) => {
    setSelectedUser(userItem);
    setEditDepartmentId(userItem.departement?.id ?? null);
    setEditShiftId(userItem.shift?.id ?? null);
    setShowEditModal(true);
  };

  const handleSaveEdit = async () => {
    if (!selectedUser || editDepartmentId == null || editShiftId == null) return;
    setSavingEdit(true);
    try {
      await axios.put(
        `${API_URL}/users/${selectedUser.id}`,
        {
          departementId: editDepartmentId,
          shiftId: editShiftId,
        },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setShowEditModal(false);
      setSelectedUser(null);
      fetchData();
    } catch (error) {
      console.error('Error saving user update', error);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteUser = (userItem: any) => {
    Alert.alert(
      'Delete User',
      `Delete "${userItem.prenom} ${userItem.nom}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await axios.delete(`${API_URL}/users/${userItem.id}`, {
                headers: { Authorization: `Bearer ${token}` },
              });
              fetchData();
            } catch (error: any) {
              Alert.alert('Error', error?.response?.data?.message || 'Failed to delete user');
            }
          },
        },
      ]
    );
  };

  const renderUser = ({ item }: { item: any }) => (
    <View style={styles.userCard}>
      <TouchableOpacity onPress={() => openEditModal(item)} style={styles.userCardBody}>
        <View style={styles.userHeader}>
          <View style={styles.userAvatarCircle}>
            <Text style={styles.userAvatarText}>
              {(item.prenom?.[0] || '').toUpperCase()}{(item.nom?.[0] || '').toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.userName}>{item.prenom} {item.nom}</Text>
            <Text style={styles.userRole}>{item.role.replace(/_/g, ' ')}</Text>
          </View>
          <Text style={styles.editHint}>Edit ›</Text>
        </View>
        <Text style={styles.userMeta}>✉ {item.email}</Text>
        <Text style={styles.userMeta}>🪪 {item.matricule}</Text>
        <View style={styles.labelRow}>
          <View style={styles.badge}><Text style={styles.badgeText}>🏢 {item.departement?.nom || 'N/A'}</Text></View>
          <View style={styles.badge}><Text style={styles.badgeText}>🕐 {item.shift?.nom || 'N/A'}</Text></View>
        </View>
      </TouchableOpacity>
      <View style={styles.userCardDivider} />
      <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDeleteUser(item)}>
        <Text style={styles.deleteBtnText}>🗑  Remove User</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Manage Users</Text>
        <TouchableOpacity style={styles.addButton} onPress={() => setShowCreateModal(true)}>
          <Text style={styles.addButtonText}>Create</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator size="large" color="#1E3A5F" />
        ) : (
          <>
            {currentUserRole === 'PLANT_MANAGER' && (
              <View style={styles.filterRow}>
                {['All Roles', 'PRODUCTION_MANAGER', 'MAINTENANCE_MANAGER', 'QUALITY_MANAGER'].map((role) => (
                  <TouchableOpacity
                    key={role}
                    style={[
                      styles.filterButton,
                      selectedRoleFilter === role && styles.filterButtonActive,
                    ]}
                    onPress={() => setSelectedRoleFilter(role)}
                  >
                    <Text style={[
                      styles.filterButtonText,
                      selectedRoleFilter === role && styles.filterButtonTextActive,
                    ]}>
                      {role === 'All Roles' ? 'All' : role.replace(/_MANAGER/, ' Mgr').replace(/_/g, ' ')}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
            {currentUserRole !== 'PLANT_MANAGER' && currentUserRole !== 'TEAM_LEADER' && (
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
            )}
            <FlatList
              data={filteredUsers}
              keyExtractor={(item) => String(item.id)}
              renderItem={renderUser}
              contentContainerStyle={styles.list}
              ListEmptyComponent={<Text style={styles.emptyText}>No users found.</Text>}
            />
          </>
        )}
      </View>

      <Modal visible={showCreateModal} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              Create {selectedCreateRole.replace(/_/g, ' ')}
            </Text>
            <ScrollView>
              {createRoles.length > 1 && (
                <>
                  <Text style={styles.labelSmall}>Role</Text>
                  <View style={styles.departmentOptions}>
                    {createRoles.map((role) => (
                      <TouchableOpacity
                        key={role}
                        style={[
                          styles.departmentButton,
                          selectedCreateRole === role && styles.departmentButtonActive,
                        ]}
                        onPress={() => setSelectedCreateRole(role)}
                      >
                        <Text
                          style={[
                            styles.departmentButtonText,
                            selectedCreateRole === role && styles.departmentButtonTextActive,
                          ]}
                        >
                          {role.replace(/_/g, ' ')}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </>
              )}
              <TextInput
                value={newUserName}
                onChangeText={setNewUserName}
                placeholder="Full name"
                style={styles.input}
              />
              <TextInput
                value={newUserEmail}
                onChangeText={setNewUserEmail}
                placeholder="Email"
                keyboardType="email-address"
                style={styles.input}
              />
              <TextInput
                value={newUserMatricule}
                onChangeText={setNewUserMatricule}
                placeholder="Matricule"
                style={styles.input}
              />
              <TextInput
                value={newUserPassword}
                onChangeText={setNewUserPassword}
                placeholder="Password"
                secureTextEntry
                style={styles.input}
              />
              <Text style={styles.labelSmall}>Department</Text>
              <View style={styles.departmentOptions}>
                {departments.map((dept) => (
                  <TouchableOpacity
                    key={dept.id}
                    style={[
                      styles.departmentButton,
                      newUserDepartmentId === dept.id && styles.departmentButtonActive,
                    ]}
                    onPress={() => setNewUserDepartmentId(dept.id)}
                  >
                    <Text
                      style={[
                        styles.departmentButtonText,
                        newUserDepartmentId === dept.id && styles.departmentButtonTextActive,
                      ]}
                    >
                      {dept.nom}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.labelSmall}>Shift</Text>
              <View style={styles.departmentOptions}>
                {shifts.map((shift) => (
                  <TouchableOpacity
                    key={shift.id}
                    style={[
                      styles.departmentButton,
                      newUserShiftId === shift.id && styles.departmentButtonActive,
                    ]}
                    onPress={() => setNewUserShiftId(shift.id)}
                  >
                    <Text
                      style={[
                        styles.departmentButtonText,
                        newUserShiftId === shift.id && styles.departmentButtonTextActive,
                      ]}
                    >
                      {shift.nom}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.modalCancelButton]}
                  onPress={() => {
                    setShowCreateModal(false);
                    resetCreateForm();
                  }}
                >
                  <Text style={styles.modalButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalButton, styles.modalSaveButton]}
                  onPress={handleCreateUser}
                  disabled={submitting || !newUserName || !newUserEmail || !newUserMatricule || !newUserPassword || newUserDepartmentId == null || newUserShiftId == null}
                >
                  <Text style={[styles.modalButtonText, styles.modalSaveText]}>
                    {submitting ? 'Saving...' : 'Save'}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={showEditModal} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit User</Text>
            <Text style={styles.labelSmall}>Department</Text>
            <View style={styles.departmentOptions}>
              {departments.map((dept) => (
                <TouchableOpacity
                  key={dept.id}
                  style={[
                    styles.departmentButton,
                    editDepartmentId === dept.id && styles.departmentButtonActive,
                  ]}
                  onPress={() => setEditDepartmentId(dept.id)}
                >
                  <Text
                    style={[
                      styles.departmentButtonText,
                      editDepartmentId === dept.id && styles.departmentButtonTextActive,
                    ]}
                  >
                    {dept.nom}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.labelSmall}>Shift</Text>
            <View style={styles.departmentOptions}>
              {shifts.map((shift) => (
                <TouchableOpacity
                  key={shift.id}
                  style={[
                    styles.departmentButton,
                    editShiftId === shift.id && styles.departmentButtonActive,
                  ]}
                  onPress={() => setEditShiftId(shift.id)}
                >
                  <Text
                    style={[
                      styles.departmentButtonText,
                      editShiftId === shift.id && styles.departmentButtonTextActive,
                    ]}
                  >
                    {shift.nom}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalCancelButton]}
                onPress={() => {
                  setShowEditModal(false);
                  setSelectedUser(null);
                }}
              >
                <Text style={styles.modalButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalSaveButton]}
                onPress={handleSaveEdit}
                disabled={savingEdit || editDepartmentId == null || editShiftId == null}
              >
                <Text style={[styles.modalButtonText, styles.modalSaveText]}>
                  {savingEdit ? 'Saving...' : 'Save'}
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
  content: {
    flex: 1,
    padding: 20,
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
  list: {
    paddingBottom: 20,
  },
  userCard: {
    backgroundColor: '#FFF',
    borderRadius: 14,
    marginBottom: 12,
    elevation: 2,
    overflow: 'hidden',
  },
  userCardBody: {
    padding: 16,
  },
  userHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  userAvatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1E3A5F',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  userAvatarText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  editHint: {
    fontSize: 13,
    color: '#AAAAAA',
    fontWeight: '600',
  },
  userName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  userRole: {
    fontSize: 11,
    color: '#1E3A5F',
    fontWeight: '600',
    marginTop: 2,
  },
  userMeta: {
    fontSize: 12,
    color: '#777',
    marginBottom: 4,
  },
  labelRow: {
    flexDirection: 'row',
    marginTop: 8,
  },
  badge: {
    backgroundColor: '#F2F4F7',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginRight: 8,
  },
  userCardDivider: {
    height: 1,
    backgroundColor: '#F2F4F7',
  },
  deleteBtn: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    backgroundColor: '#FFF5F5',
  },
  deleteBtnText: {
    color: '#D32F2F',
    fontSize: 13,
    fontWeight: '700',
  },
  badgeText: {
    fontSize: 12,
    color: '#1E3A5F',
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 32,
    color: '#777',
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
    maxHeight: '85%',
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