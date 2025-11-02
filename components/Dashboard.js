
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, FlatList, ActivityIndicator, Alert, TextInput
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { db, auth } from '../firebase';
import { collection, query, where, onSnapshot, addDoc, doc, updateDoc, deleteDoc, writeBatch, getDocs } from "firebase/firestore";
import AddTask from './AddTask';
import CalendarScreen from './CalendarScreen'; // Import the new screen

const Dashboard = () => {
  const [activeTab, setActiveTab] = useState('Plan');
  const [isAddTaskVisible, setIsAddTaskVisible] = useState(false);
  const [isCalendarVisible, setIsCalendarVisible] = useState(false); // State for calendar modal
  const [plannedTasks, setPlannedTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isDeleteAllModalVisible, setIsDeleteAllModalVisible] = useState(false);
  const [deleteAllConfirmationText, setDeleteAllConfirmationText] = useState('');
  const [taskToComplete, setTaskToComplete] = useState(null);
  const [isCompleteConfirmVisible, setIsCompleteConfirmVisible] = useState(false);

  useEffect(() => {
    if (!auth.currentUser) {
      setLoading(false);
      return;
    }
    const q = query(collection(db, "tasks"), where("userId", "==", auth.currentUser.uid));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const tasks = [];
      querySnapshot.forEach((doc) => {
        tasks.push({ ...doc.data(), id: doc.id });
      });
      tasks.sort((a, b) => b.id - a.id);
      setPlannedTasks(tasks);
      setLoading(false);
    }, (error) => {
        console.error("Error fetching tasks: ", error);
        setLoading(false);
    });

    return () => unsubscribe();
  }, [auth.currentUser]);

  const handleAddTask = async (newTask) => {
    if (auth.currentUser) {
      try {
        await addDoc(collection(db, "tasks"), {
          ...newTask,
          userId: auth.currentUser.uid
        });
        setIsAddTaskVisible(false);
      } catch (error) {
          console.error("Error adding task: ", error);
          // Re-enable the submit button in AddTask if there was an error
          throw error;
      }
    }
  }

  const deleteTask = async (taskId) => {
    try {
        await deleteDoc(doc(db, "tasks", taskId));
    } catch (error) {
        console.error("Error deleting task: ", error);
        Alert.alert("Error", "Could not delete the task.");
    }
  };

  const toggleTaskCompletion = async (task) => {
      const taskRef = doc(db, "tasks", task.id);
      const isCompleting = !task.completed;

      if (!isCompleting) {
          await updateDoc(taskRef, { completed: false });
          return;
      }

      setTaskToComplete(task);
      setIsCompleteConfirmVisible(true);
  };

  const handleKeepCompleted = async () => {
      if (!taskToComplete) return;
      const taskRef = doc(db, "tasks", taskToComplete.id);
      await updateDoc(taskRef, { completed: true });
      setIsCompleteConfirmVisible(false);
      setTaskToComplete(null);
  };

  const handleDeleteFromConfirm = async () => {
      if (!taskToComplete) return;
      await deleteTask(taskToComplete.id);
      setIsCompleteConfirmVisible(false);
      setTaskToComplete(null);
  };

  const toggleSubTaskCompletion = async (task, subTaskId) => {
    const taskRef = doc(db, "tasks", task.id);
    const updatedChecklist = task.checklist.map(item =>
      item.id === subTaskId ? { ...item, completed: !item.completed } : item
    );
    await updateDoc(taskRef, {
      checklist: updatedChecklist
    });
  };

  const handleDeleteAllPress = () => {
      setIsDeleteAllModalVisible(true);
  }

  const confirmDeleteAll = async () => {
      if (deleteAllConfirmationText.toLowerCase() === 'delete') {
          await deleteAllTasks();
          setIsDeleteAllModalVisible(false);
          setDeleteAllConfirmationText('');
      } else {
          Alert.alert("Incorrect Confirmation", "The text you entered was incorrect. No tasks were deleted.");
      }
  }

  const deleteAllTasks = async () => {
      if (!auth.currentUser) return;
      setLoading(true);
      const batch = writeBatch(db);
      const q = query(collection(db, "tasks"), where("userId", "==", auth.currentUser.uid));
      try {
          const querySnapshot = await getDocs(q);
          querySnapshot.forEach((doc) => {
              batch.delete(doc.ref);
          });
          await batch.commit();
      } catch (error) {
          console.error("Error deleting all tasks: ", error);
          Alert.alert("Error", "Could not delete all tasks.");
          setLoading(false);
      }
  };
  
  const formatDisplayDate = (dateString) => {
      if (!dateString) return null;
      // The string from the DB can be in two formats: "YYYY-MM-DD" or "Month Day, Year"
      // The Date constructor can handle both.
      const date = new Date(dateString);
      // Adjust for timezone offset to prevent day-before issues
      const userTimezoneOffset = date.getTimezoneOffset() * 60000;
      const adjustedDate = new Date(date.getTime() + userTimezoneOffset);

      return adjustedDate.toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' });
  }

  const renderTask = ({ item }) => (
    <View style={styles.card}>
        <TouchableOpacity style={styles.taskHeader} onPress={() => toggleTaskCompletion(item)}>
            <View style={[styles.radioOuter, item.completed && styles.radioOuterCompleted]}>
                {item.completed && <View style={styles.radioInner} />}
            </View>
            <Text style={[styles.taskTitle, item.completed && styles.taskCompleted]}>{item.title}</Text>
        </TouchableOpacity>

        <View style={styles.taskDetailsContainer}>
            {!!item.notes && <Text style={styles.taskDetailText}><Ionicons name="reader-outline" size={16} /> {item.notes}</Text>}
            {!!item.time && <Text style={styles.taskDetailText}><Ionicons name="time-outline" size={16} /> {item.time}</Text>}
            {!!item.date && <Text style={styles.taskDetailText}><Ionicons name="calendar-outline" size={16} /> {formatDisplayDate(item.date)}</Text>}
            {!!item.tag && <Text style={styles.taskDetailText}><Ionicons name="pricetag-outline" size={16} /> {item.tag}</Text>}

            {item.checklist && item.checklist.length > 0 && (
                <View style={styles.checklistDisplayContainer}>
                    {item.checklist.map(subTask => (
                        <TouchableOpacity key={subTask.id} style={styles.subTask} onPress={() => toggleSubTaskCompletion(item, subTask.id)}>
                            <Ionicons name={subTask.completed ? 'checkbox' : 'square-outline'} size={20} color={subTask.completed ? '#8A2BE2' : '#CCC'} />
                            <Text style={[styles.subTaskText, subTask.completed && styles.taskCompleted]}>{subTask.text}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
            )}
        </View>
    </View>
);


  return (
    <View style={styles.container}>
        {/* Calendar Modal */}
        <CalendarScreen 
            isVisible={isCalendarVisible} 
            onClose={() => setIsCalendarVisible(false)} 
            tasks={plannedTasks} 
        />

        {/* Complete Task Confirmation Modal */}
        <Modal
            visible={isCompleteConfirmVisible}
            transparent={true}
            animationType="fade"
            onRequestClose={() => setIsCompleteConfirmVisible(false)}
        >
            <View style={styles.confirmModalContainer}>
                <View style={styles.confirmModalContent}>
                    <Ionicons name="checkmark-circle-outline" size={50} color="#8A2BE2" style={{alignSelf: 'center', marginBottom: 10}}/>
                    <Text style={styles.confirmModalTitle}>Task Completed!</Text>
                    <Text style={styles.confirmModalText}>Delete this task permanently?</Text>
                    <View style={styles.confirmModalButtonsRow}>
                        <TouchableOpacity style={[styles.confirmModalButton, styles.keepButton]} onPress={handleKeepCompleted}>
                            <Text style={styles.keepButtonText}>No, Keep It</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.confirmModalButton, styles.deleteButton]} onPress={handleDeleteFromConfirm}>
                            <Text style={styles.deleteButtonText}>Yes, Delete</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>

        {/* Delete All Modal */}
        <Modal
            visible={isDeleteAllModalVisible}
            transparent={true}
            animationType="fade"
            onRequestClose={() => setIsDeleteAllModalVisible(false)}
        >
            <View style={styles.deleteAllModalContainer}>
                <View style={styles.deleteAllModalContent}>
                    <Text style={styles.deleteAllModalTitle}>Delete All Tasks?</Text>
                    <Text style={styles.deleteAllModalText}>This action is permanent. Please type 'delete' below to confirm.</Text>
                    <TextInput
                        style={styles.deleteAllInput}
                        placeholder="delete"
                        value={deleteAllConfirmationText}
                        onChangeText={setDeleteAllConfirmationText}
                        autoCapitalize="none"
                    />
                    <View style={styles.deleteAllButtonsRow}>
                        <TouchableOpacity style={[styles.deleteAllButton, styles.cancelButton]} onPress={() => setIsDeleteAllModalVisible(false)}>
                            <Text style={styles.cancelButtonText}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.deleteAllButton, styles.confirmDeleteButton]} onPress={confirmDeleteAll}>
                            <Text style={styles.confirmDeleteButtonText}>Delete All</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>

      {/* Add Task Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={isAddTaskVisible}
        onRequestClose={() => setIsAddTaskVisible(false)}
      >
        <AddTask onClose={() => setIsAddTaskVisible(false)} onAddTask={handleAddTask} />
      </Modal>

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.todayButton} onPress={() => setIsCalendarVisible(true)}>
          <Ionicons name="calendar-outline" size={20} color="black" style={{ marginRight: 5 }} />
          <Text>Today</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Plan</Text>
        <View style={styles.headerRight}>
            <TouchableOpacity onPress={handleDeleteAllPress}>
                <Ionicons name="trash-outline" size={24} color="red" />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => auth.signOut()} style={{marginLeft: 15}}>
                <Ionicons name="log-out-outline" size={28} color="black" />
            </TouchableOpacity>
        </View>
      </View>

      {/* Main Content */}
      <View style={styles.mainContent}>
        <Text style={styles.sectionTitle}>Planned</Text>
        {loading ? (
          <ActivityIndicator size="large" color="#8A2BE2" style={{marginTop: 20}} />
        ) : (
          <FlatList
            data={plannedTasks}
            renderItem={renderTask}
            keyExtractor={item => item.id}
            ListEmptyComponent={<View style={{alignItems: 'center', marginTop: 40}}><Text>No tasks planned. Tap '+' to add one!</Text></View>}
            contentContainerStyle={{ paddingBottom: 150 }}
          />
        )}
      </View>

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={() => setIsAddTaskVisible(true)}>
        <Ionicons name="add" size={32} color="white" />
      </TouchableOpacity>

      {/* Bottom Tab Bar */}
      <View style={styles.bottomTabBar}>
        {['Plan', 'Explore', 'Focus', 'Learn'].map(tabName => (
          <TouchableOpacity key={tabName} style={styles.tab} onPress={() => setActiveTab(tabName)}>
            <Ionicons
              name={{
                Plan: 'list',
                Explore: 'search',
                Focus: 'disc-outline',
                Learn: 'book-outline'
              }[tabName]}
              size={24}
              color={activeTab === tabName ? '#8A2BE2' : 'black'}
            />
            <Text style={[styles.tabText, activeTab === tabName && styles.activeTabText]}>{tabName}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 40, // Adjust for status bar
    paddingBottom: 10,
    backgroundColor: '#FFF',
  },
  headerRight: {
      flexDirection: 'row',
      alignItems: 'center',
  },
  todayButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#F0F0F0',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  mainContent: {
      flex: 1,
      paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 16,
  },
  card: {
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
    backgroundColor: '#FFFFFF',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
  },
  taskHeader: {
      flexDirection: 'row',
      alignItems: 'center',
  },
  taskTitle: {
    fontSize: 18,
    fontWeight: '500',
    marginLeft: 10,
  },
  taskCompleted: {
    textDecorationLine: 'line-through',
    color: '#AAA'
  },
  radioOuter: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#CCC',
    justifyContent: 'center',
    alignItems: 'center'
  },
  radioOuterCompleted: {
    borderColor: '#8A2BE2'
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#8A2BE2'
  },
  taskDetailsContainer: {
      marginTop: 10,
      paddingLeft: 34, // Align with title text
  },
  taskDetailText: {
      fontSize: 15,
      color: '#555',
      marginBottom: 5,
      alignItems: 'center',
  },
  checklistDisplayContainer: {
      marginTop: 10,
  },
  subTask: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 4,
  },
  subTaskText: {
      marginLeft: 8,
      fontSize: 16,
      color: '#333'
  },
  fab: {
    position: 'absolute',
    right: 30,
    bottom: 100,
    backgroundColor: '#8A2BE2',
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
  },
  bottomTabBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 80,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderTopWidth: 1,
    borderTopColor: '#EEE',
  },
  tab: {
    alignItems: 'center',
  },
  tabText: {
    fontSize: 12,
  },
  activeTabText: {
    color: '#8A2BE2'
  },
  // Delete All Modal Styles
  deleteAllModalContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: 'rgba(0,0,0,0.6)',
  },
  deleteAllModalContent: {
      width: '90%',
      backgroundColor: 'white',
      borderRadius: 10,
      padding: 20,
  },
  deleteAllModalTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      marginBottom: 10,
  },
  deleteAllModalText: {
      fontSize: 16,
      marginBottom: 15,
  },
  deleteAllInput: {
      borderWidth: 1,
      borderColor: '#DDD',
      borderRadius: 5,
      padding: 10,
      fontSize: 16,
      marginBottom: 20,
  },
  deleteAllButtonsRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
  },
  deleteAllButton: {
      flex: 1,
      padding: 10,
      borderRadius: 5,
      alignItems: 'center',
  },
  cancelButton: {
      backgroundColor: '#EEE',
      marginRight: 10,
  },
  cancelButtonText: {
      fontWeight: 'bold',
  },
  confirmDeleteButton: {
      backgroundColor: 'red',
  },
  confirmDeleteButtonText: {
      color: 'white',
      fontWeight: 'bold',
  },
  // Confirm Complete Modal Styles
  confirmModalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  confirmModalContent: {
      width: '90%',
      backgroundColor: 'white',
      borderRadius: 20,
      padding: 25,
      alignItems: 'center',
      elevation: 5,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.25,
      shadowRadius: 3.84,
  },
  confirmModalTitle: {
      fontSize: 22,
      fontWeight: 'bold',
      color: '#333',
      marginBottom: 5,
  },
  confirmModalText: {
      fontSize: 16,
      color: '#666',
      marginBottom: 25,
      textAlign: 'center',
  },
  confirmModalButtonsRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      width: '100%',
  },
  confirmModalButton: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
  },
  keepButton: {
      backgroundColor: '#F0F0F0',
      marginRight: 10,
  },
  keepButtonText: {
      color: '#333',
      fontWeight: 'bold',
      fontSize: 16,
  },
  deleteButton: {
      backgroundColor: '#FF4444',
  },
  deleteButtonText: {
      color: 'white',
      fontWeight: 'bold',
      fontSize: 16,
  },
});

export default Dashboard;
