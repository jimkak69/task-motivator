
// This is a one-time script to migrate date formats in Firestore.
const { initializeApp } = require("firebase/app");
const { getFirestore, collection, getDocs, writeBatch } = require("firebase/firestore");

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyDQ7oD4YAqkbq7IC0w8VHkeIGg9URGqRQ0",
    authDomain: "project-5580981381692135767.firebaseapp.com",
    projectId: "project-5580981381692135767",
    storageBucket: "project-5580981381692135767.appspot.com",
    messagingSenderId: "849598568281",
    appId: "1:849598568281:web:8cd3bddb0d1210742a9e48"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const migrateDates = async () => {
    console.log("Starting date migration...");
    const tasksRef = collection(db, "tasks");
    const batch = writeBatch(db);
    let updates = 0;

    try {
        const querySnapshot = await getDocs(tasksRef);
        
        querySnapshot.forEach(doc => {
            const task = doc.data();
            const originalDate = task.date;

            // Check if the date is in the old "Month Day, Year" format
            if (originalDate && !/^\d{4}-\d{2}-\d{2}$/.test(originalDate)) {
                const parsedDate = new Date(originalDate);
                if (!isNaN(parsedDate.getTime())) {
                    const year = parsedDate.getFullYear();
                    const month = String(parsedDate.getMonth() + 1).padStart(2, '0');
                    const day = String(parsedDate.getDate()).padStart(2, '0');
                    const newDate = `${year}-${month}-${day}`;
                    
                    if (newDate !== originalDate) {
                        batch.update(doc.ref, { date: newDate });
                        updates++;
                        console.log(`Scheduling update for task ${doc.id}: '${originalDate}' -> '${newDate}'`);
                    }
                } else {
                    console.warn(`Could not parse date for task ${doc.id}: ${originalDate}`);
                }
            }
        });

        if (updates > 0) {
            await batch.commit();
            console.log(`Successfully migrated ${updates} task dates.`);
        } else {
            console.log("No tasks required migration.");
        }

    } catch (error) {
        console.error("Error during date migration:", error);
    }
};

migrateDates();
