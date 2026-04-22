// --- FIREBASE CONFIGURATION ---
const firebaseConfig = {
    apiKey: "AIzaSyCu-Xuf7Ek9NFPMQJHyRDMqdzUPiPln7Dc",
    authDomain: "expense-tracker-38a19.firebaseapp.com",
    projectId: "expense-tracker-38a19",
    storageBucket: "expense-tracker-38a19.firebasestorage.app",
    messagingSenderId: "1092873984898",
    appId: "1:1092873984898:web:027875386f19877eac8d9b",
    measurementId: "G-R1W7CLS6S3"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const expensesCol = db.collection("expenses");

// --- DOM ELEMENTS ---
const expenseForm = document.getElementById('expense-form');
const expenseList = document.getElementById('expense-list');
const totalAmountDisplay = document.getElementById('total-amount');
const submitBtn = expenseForm.querySelector('button[type="submit"]');
const monthFilter = document.getElementById('month-filter');

// Set default date and month filter
const now = new Date();
document.getElementById('date').valueAsDate = now;
monthFilter.value = now.toISOString().slice(0, 7); // YYYY-MM

// --- FUNCTIONS ---

let unsubscribe = null;

function startListening() {
    // If we're already listening, stop first
    if (unsubscribe) unsubscribe();

    const selectedMonth = monthFilter.value; // Format: YYYY-MM
    const [year, month] = selectedMonth.split('-').map(Number);
    const dateObj = new Date(year, month - 1, 1);
    const monthName = dateObj.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    
    // Update summary label (Prominent Badge)
    document.getElementById('current-month-display').innerText = monthName;

    const startDate = `${selectedMonth}-01`;
    const endDate = `${selectedMonth}-31`; 

    // Visual feedback while loading
    expenseList.innerHTML = '<p class="text-center text-muted py-4 small">Synchronizing data...</p>';

    // Query: Filter by date range and order
    unsubscribe = expensesCol
        .where("date", ">=", startDate)
        .where("date", "<=", endDate)
        .orderBy("date", "desc")
        .orderBy("createdAt", "desc")
        .onSnapshot((snapshot) => {
            let html = '';
            let total = 0;
            let lastDateHeader = '';

            snapshot.forEach((doc) => {
                const expense = doc.data();
                total += expense.amount;

                const currentDateHeader = formatDateHeader(expense.date);
                
                if (currentDateHeader !== lastDateHeader) {
                    html += `<h6 class="text-secondary fw-bold mt-4 mb-2 ps-2 text-uppercase small" style="letter-spacing: 1px;">${currentDateHeader}</h6>`;
                    lastDateHeader = currentDateHeader;
                }

                html += `
                    <div class="expense-item shadow-sm border-0 mb-2">
                        <div class="item-info">
                            <h5 class="mb-1 fw-bold text-dark">${expense.description}</h5>
                            <p class="text-muted small mb-0">${expense.category}</p>
                        </div>
                        <div class="item-right d-flex align-items-center gap-3">
                            <span class="item-amount">-$${expense.amount.toFixed(2)}</span>
                            <button class="btn btn-sm btn-light delete-btn rounded-circle" onclick="deleteExpense('${doc.id}')">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                            </button>
                        </div>
                    </div>
                `;
            });

            expenseList.innerHTML = html || `<p class="text-center text-muted py-5 small">No expenses found for ${selectedMonth}.</p>`;
            totalAmountDisplay.innerText = total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        }, (error) => {
            console.error("Snapshot error: ", error);
            expenseList.innerHTML = `<div class="alert alert-danger small">
                <strong>Database Error:</strong> ${error.message}<br>
                <small>If this query is new, check the console for an index creation link.</small>
            </div>`;
        });
}

// Listen for filter changes
monthFilter.addEventListener('change', startListening);

// Previous and Next month navigation
document.getElementById('prev-month').addEventListener('click', (e) => {
    e.preventDefault();
    const [year, month] = monthFilter.value.split('-').map(Number);
    // Create date for the 1st of the currently selected month
    const d = new Date(year, month - 1, 1);
    // Subtract 1 month
    d.setMonth(d.getMonth() - 1);
    
    const newYear = d.getFullYear();
    const newMonth = String(d.getMonth() + 1).padStart(2, '0');
    monthFilter.value = `${newYear}-${newMonth}`;
    startListening();
});

document.getElementById('next-month').addEventListener('click', (e) => {
    e.preventDefault();
    const [year, month] = monthFilter.value.split('-').map(Number);
    // Create date for the 1st of the currently selected month
    const d = new Date(year, month - 1, 1);
    // Add 1 month
    d.setMonth(d.getMonth() + 1);
    
    const newYear = d.getFullYear();
    const newMonth = String(d.getMonth() + 1).padStart(2, '0');
    monthFilter.value = `${newYear}-${newMonth}`;
    startListening();
});

// Start initial listener
startListening();

// Helper function to format date headers
function formatDateHeader(dateStr) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const expenseDate = new Date(dateStr);
    expenseDate.setHours(0, 0, 0, 0);

    const formattedDate = expenseDate.toLocaleDateString(undefined, { 
        day: 'numeric', 
        month: 'long', 
        year: 'numeric' 
    });

    if (expenseDate.getTime() === today.getTime()) return `${formattedDate} (Today)`;
    if (expenseDate.getTime() === yesterday.getTime()) return `${formattedDate} (Yesterday)`;
    
    return formattedDate;
}

// Add Expense
expenseForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const description = document.getElementById('description').value;
    const amount = parseFloat(document.getElementById('amount').value);
    const category = document.getElementById('category').value;
    const date = document.getElementById('date').value;

    // Visual feedback
    submitBtn.disabled = true;
    submitBtn.innerText = "Saving...";

    try {
        await expensesCol.add({
            description,
            amount,
            category,
            date,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        expenseForm.reset();
        document.getElementById('date').valueAsDate = new Date();
        
        // If the added expense is in a different month, switch to that month
        const expenseMonth = date.slice(0, 7);
        if (monthFilter.value !== expenseMonth) {
            monthFilter.value = expenseMonth;
            startListening();
        }
    } catch (error) {
        console.error("Error adding document: ", error);
        alert("Error saving: " + error.message);
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerText = "Add Expense";
    }
});

// Delete Expense
window.deleteExpense = async (id) => {
    if (confirm('Delete this expense?')) {
        try {
            await expensesCol.doc(id).delete();
        } catch (error) {
            console.error("Error deleting document: ", error);
            alert("Error deleting: " + error.message);
        }
    }
};



