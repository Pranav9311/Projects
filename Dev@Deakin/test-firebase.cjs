// This is a Node.js test script to verify Firebase connection (CommonJS version)
const { initializeApp } = require('firebase/app');
const { getAuth, createUserWithEmailAndPassword } = require('firebase/auth');
const { getFirestore, doc, setDoc, getDoc } = require('firebase/firestore');

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCeSeQAwOoQrxcsT7ZpPKMA7BXfBziqAFI",
  authDomain: "sit313-e7fa4.firebaseapp.com",
  projectId: "sit313-e7fa4",
  storageBucket: "sit313-e7fa4.firebasestorage.app",
  messagingSenderId: "466918119981",
  appId: "1:466918119981:web:6f431f96977401671476a4",
  measurementId: "G-THC1CS0QP9"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const testFirebaseConnection = async () => {
  console.log('🚀 Testing Firebase connection...');
  
  try {
    // Test Authentication
    console.log('🔑 Testing Authentication...');
    const testEmail = `test-${Date.now()}@test.com`;
    const testPassword = 'test1234';
    
    // Create test user
    console.log(`Creating test user: ${testEmail}`);
    const userCredential = await createUserWithEmailAndPassword(auth, testEmail, testPassword);
    console.log('✅ Authentication test passed - User created:', userCredential.user.uid);
    
    // Test Firestore
    console.log('📝 Testing Firestore...');
    const testDocRef = doc(db, 'test', 'connection-test');
    const testData = {
      test: 'Firebase connection is working!',
      timestamp: new Date().toISOString(),
      userId: userCredential.user.uid
    };
    
    console.log('Writing test document to Firestore...');
    await setDoc(testDocRef, testData);
    
    // Verify write
    console.log('Reading test document from Firestore...');
    const docSnap = await getDoc(testDocRef);
    if (docSnap.exists()) {
      console.log('✅ Firestore test passed - Document written and read successfully');
      console.log('📄 Document data:', JSON.stringify(docSnap.data(), null, 2));
    } else {
      console.error('❌ Firestore test failed - Document not found');
    }
    
    console.log('🎉 All tests completed successfully!');
    
  } catch (error) {
    console.error('❌ Firebase test failed:', error.message);
    console.error('🔍 Error code:', error.code);
    console.error('Stack trace:', error.stack);
    
    if (error.code === 'auth/email-already-in-use') {
      console.log('ℹ️  Test user already exists - this is okay');
    }
  }
};

// Run the test
testFirebaseConnection();
