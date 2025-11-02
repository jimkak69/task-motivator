
import React, { useState, useMemo, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Modal, TextInput, Button, Platform, ScrollView } from 'react-native';
import { Calendar } from 'react-native-calendars';
import { Ionicons } from '@expo/vector-icons';
import { db, auth } from '../firebase';
import { collection, addDoc, query, where, onSnapshot } from "firebase/firestore";

const TaskItem = ({ item }) => (
    <View style={styles.taskItem}>
        <View style={styles.taskTiming}>
            <Text style={styles.taskTime}>{item.time}</Text>
        </View>
        <View style={styles.taskDetails}>
            <Text style={styles.taskTitle}>{item.title}</Text>
            {!!item.notes && <Text style={styles.taskNotes}>{item.notes}</Text>}
        </View>
    </View>
);

const EventItem = ({ item }) => (
    <View style={styles.taskItem}>
        <View style={styles.taskDetails}>
            <Text style={styles.taskTitle}>{item.title}</Text>
        </View>
    </View>
);

const CalendarScreen = ({ isVisible, onClose, tasks }) => {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [isAddEventModalVisible, setAddEventModalVisible] = useState(false);
  const [events, setEvents] = useState([]);
  const [newEventTitle, setNewEventTitle] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!auth.currentUser) return;

    const q = query(collection(db, "events"), where("userId", "==", auth.currentUser.uid));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const events = [];
      querySnapshot.forEach((doc) => {
        events.push({ ...doc.data(), id: doc.id });
      });
      setEvents(events);
    });

    return () => unsubscribe();
  }, [auth.currentUser]);

  const handleAddEvent = async () => {
    if (isSubmitting) return;

    if (newEventTitle.trim() === '') {
      alert('Please enter an event title.');
      return;
    }
    if (!auth.currentUser) {
        alert('You must be logged in to add an event.');
        return;
    }

    setIsSubmitting(true);
    const eventDate = selectedDate;

    try {
        await addDoc(collection(db, "events"), {
            title: newEventTitle,
            date: eventDate,
            userId: auth.currentUser.uid
        });
        setNewEventTitle('');
        setAddEventModalVisible(false);
    } catch (error) {
        console.error("Error adding event: ", error);
        alert("Failed to add event.");
    } finally {
        setIsSubmitting(false);
    }
  };
  
  const markedDates = useMemo(() => {
    const marks = {};
    if (Array.isArray(tasks)) {
        tasks.forEach(task => {
            if (task && task.date && typeof task.date === 'string') {
                marks[task.date] = { ...marks[task.date], dots: [...(marks[task.date]?.dots || []), { key: task.id, color: '#8A2BE2' }] };
            }
        });
    }
    if (Array.isArray(events)) {
        events.forEach(event => {
            if (event && event.date && typeof event.date === 'string') {
                marks[event.date] = { ...marks[event.date], dots: [...(marks[event.date]?.dots || []), { key: event.id, color: 'blue' }] };
            }
        });
    }
    
    if (marks[selectedDate]) {
        marks[selectedDate].selected = true;
        marks[selectedDate].selectedColor = '#8A2BE2';
    } else {
        marks[selectedDate] = { selected: true, selectedColor: '#8A2BE2' };
    }
    return marks;
  }, [tasks, events, selectedDate]);

  const tasksForSelectedDate = useMemo(() => {
      return Array.isArray(tasks) ? tasks.filter(t => t.date === selectedDate) : [];
  }, [tasks, selectedDate]);

  const eventsForSelectedDate = useMemo(() => {
    return Array.isArray(events) ? events.filter(e => e.date === selectedDate) : [];
  }, [events, selectedDate]);

  const onDayPress = (day) => {
    setSelectedDate(day.dateString);
  };
  
  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
            <TouchableOpacity onPress={() => setAddEventModalVisible(true)} style={styles.addEventButton}>
              <Ionicons name="add-circle" size={30} color="#8A2BE2" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Calendar</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <Ionicons name="close-circle" size={30} color="#8A2BE2" />
            </TouchableOpacity>
        </View>

        <Modal
            visible={isAddEventModalVisible}
            animationType="slide"
            transparent={true}
            onRequestClose={() => setAddEventModalVisible(false)}
        >
            <View style={styles.modalContainer}>
              <View style={styles.modalView}>
                <Text style={styles.modalTitle}>Add New Event</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Event Title"
                  value={newEventTitle}
                  onChangeText={setNewEventTitle}
                />
                <View style={styles.modalButtons}>
                  <Button title="Cancel" onPress={() => setAddEventModalVisible(false)} color="#FF3B30" />
                  <Button title="Save Event" onPress={handleAddEvent} color="#8A2BE2" disabled={isSubmitting} />
                </View>
              </View>
            </View>
        </Modal>

        <Calendar
          current={selectedDate}
          onDayPress={onDayPress}
          markedDates={markedDates}
          markingType={'multi-dot'}
          theme={{
            backgroundColor: '#ffffff',
            calendarBackground: '#ffffff',
            textSectionTitleColor: '#b6c1cd',
            selectedDayBackgroundColor: '#8A2BE2',
            selectedDayTextColor: '#ffffff',
            todayTextColor: '#8A2BE2',
            dayTextColor: '#2d4150',
            textDisabledColor: '#d9e1e8',
            arrowColor: '#8A2BE2',
            monthTextColor: '#8A2BE2',
            indicatorColor: 'blue',
            textDayFontWeight: '300',
            textMonthFontWeight: 'bold',
            textDayHeaderFontWeight: '300',
            textDayFontSize: 16,
            textMonthFontSize: 18,
            textDayHeaderFontSize: 14,
            selectedDotColor: '#ffffff'
          }}
          style={styles.calendar}
        />

        <ScrollView style={styles.taskListContainer}>
            {tasksForSelectedDate.length > 0 &&
                <View>
                    <Text style={styles.listTitle}>Tasks</Text>
                    <FlatList
                        data={tasksForSelectedDate}
                        renderItem={({item}) => <TaskItem item={item} />}
                        keyExtractor={item => item.id}
                        scrollEnabled={false}
                    />
                </View>
            }
            {eventsForSelectedDate.length > 0 &&
                <View>
                    <Text style={styles.listTitle}>Events</Text>
                    <FlatList
                        data={eventsForSelectedDate}
                        renderItem={({item}) => <EventItem item={item} />}
                        keyExtractor={item => item.id}
                        scrollEnabled={false}
                    />
                </View>
            }
            {tasksForSelectedDate.length === 0 && eventsForSelectedDate.length === 0 &&
                <View style={styles.emptyList}>
                    <Text>No tasks or events for this day.</Text>
                </View>
            }
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8F9FA',
        paddingTop: 50,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingBottom: 10,
        paddingHorizontal: 16,
    },
    headerTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#333',
    },
    closeButton: {
        position: 'absolute',
        right: 16,
        top: -5
    },
    addEventButton: {
      position: 'absolute',
      left: 16,
      top: -5
    },
    calendar: {
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    taskListContainer: {
        flex: 1,
        paddingHorizontal: 20,
        paddingTop: 20,
    },
    taskItem: {
        flexDirection: 'row',
        marginBottom: 15,
        alignItems: 'flex-start',
    },
    taskTiming: {
        marginRight: 15,
        alignItems: 'center',
    },
    taskTime: {
        fontWeight: 'bold',
        color: '#8A2BE2',
    },
    taskDetails: {
        flex: 1,
        backgroundColor: '#fff',
        padding: 15,
        borderRadius: 10,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
    },
    taskTitle: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 4,
    },
    taskNotes: {
        fontSize: 14,
        color: '#666',
    },
    emptyList: {
        alignItems: 'center',
        marginTop: 30,
    },
    modalContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    modalView: {
      margin: 20,
      backgroundColor: 'white',
      borderRadius: 20,
      padding: 35,
      alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.25,
      shadowRadius: 4,
      elevation: 5,
    },
    modalTitle: {
      fontSize: 20,
      marginBottom: 15,
      fontWeight: 'bold',
    },
    input: {
      width: 250,
      height: 40,
      borderColor: 'gray',
      borderWidth: 1,
      marginBottom: 20,
      paddingHorizontal: 10,
      borderRadius: 5,
    },
    modalButtons: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      width: '100%',
    },
    listTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
        marginTop: 20,
        marginBottom: 10,
    },
});

export default CalendarScreen;
