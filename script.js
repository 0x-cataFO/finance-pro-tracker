// --- 1. STATE & VARIABLES ---
let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
let chartInstance = null;

const viewDashboard = document.getElementById('dashboard-view');
const viewTransactions = document.getElementById('transactions-view');
const modal = document.getElementById('modal-overlay');
const pageTitle = document.getElementById('page-title');

// --- 2. INITIALIZATION ---
function init() {
    updateUI();
    loadTheme();
    renderChart();
}

// --- 3. TRANSACTION LOGIC ---
function addTransaction(e) {
    e.preventDefault();
    
    const amountVal = parseFloat(document.getElementById('amount').value);
    
    // Validation
    if(isNaN(amountVal) || amountVal <= 0){
        alert("Please enter a valid positive amount");
        return;
    }

    const transaction = {
        id: Date.now(),
        desc: document.getElementById('desc').value,
        amount: amountVal,
        type: document.getElementById('type').value,
        category: document.getElementById('category').value,
        date: new Date().toLocaleDateString()
    };

    transactions.unshift(transaction); // Add to top
    saveData();
    updateUI();
    closeModal();
    document.getElementById('transaction-form').reset();
}

function deleteTransaction(id) {
    if(confirm('Are you sure you want to delete this transaction?')) {
        transactions = transactions.filter(t => t.id !== id);
        saveData();
        updateUI();
    }
}

// --- 4. UI UPDATES ---
function updateUI() {
    // Calculate Totals
    const income = transactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);
        
    const expense = transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);

    const balance = income - expense;

    // Update Text
    document.getElementById('total-balance').innerText = formatMoney(balance);
    document.getElementById('total-income').innerText = `+${formatMoney(income)}`;
    document.getElementById('total-expense').innerText = `-${formatMoney(expense)}`;

    // Update List & Chart
    renderTransactionList(transactions);
    updateChartData(income, expense);
}

// --- 5. RENDER LIST (CLEAN HTML) ---
function renderTransactionList(data) {
    const listEl = document.getElementById('full-transaction-list');
    listEl.innerHTML = '';

    if (data.length === 0) {
        listEl.innerHTML = '<p class="empty-state">No transactions found.</p>';
        return;
    }

    data.forEach(t => {
        const item = document.createElement('li');
        item.className = 'transaction-item'; 

        // Determine variant classes
        const typeClass = t.type === 'income' ? 'income' : 'expense';
        const sign = t.type === 'income' ? '+' : '-';
        const icon = t.type === 'income' ? '💰' : '💸';

        item.innerHTML = `
            <div class="t-info">
                <div class="t-icon ${typeClass}">${icon}</div>
                <div>
                    <div class="t-desc">${t.desc}</div>
                    <div class="t-meta">${t.category} • ${t.date}</div>
                </div>
            </div>
            <div class="t-right">
                <div class="t-amount ${typeClass}">${sign}${formatMoney(t.amount)}</div>
                <button class="delete-btn" onclick="deleteTransaction(${t.id})">Delete</button>
            </div>
        `;
        listEl.appendChild(item);
    });
}

// --- 6. SEARCH & FILTER ---
function filterTransactions() {
    const query = document.getElementById('search').value.toLowerCase();
    const filtered = transactions.filter(t => 
        t.desc.toLowerCase().includes(query) || 
        t.category.toLowerCase().includes(query)
    );
    renderTransactionList(filtered);
}

// --- 7. EXPORT CSV ---
function exportCSV() {
    if (transactions.length === 0) {
        alert("No data to export!");
        return;
    }
    
    let csvContent = "data:text/csv;charset=utf-8,ID,Description,Amount,Type,Category,Date\n";
    
    transactions.forEach(t => {
        const row = `${t.id},"${t.desc}",${t.amount},${t.type},${t.category},${t.date}`;
        csvContent += row + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "finance_data.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// --- 8. HELPER FUNCTIONS ---
function formatMoney(num) {
    return '$' + num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function saveData() {
    localStorage.setItem('transactions', JSON.stringify(transactions));
}

// View Switching (SPA Behavior)
function switchView(viewName) {
    viewDashboard.classList.add('hidden');
    viewTransactions.classList.add('hidden');
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));

    if (viewName === 'dashboard') {
        viewDashboard.classList.remove('hidden');
        pageTitle.innerText = "Dashboard";
        document.querySelectorAll('.nav-btn')[0].classList.add('active');
    } else {
        viewTransactions.classList.remove('hidden');
        pageTitle.innerText = "Transactions";
        document.querySelectorAll('.nav-btn')[1].classList.add('active');
        document.getElementById('search').value = ''; 
        renderTransactionList(transactions); 
    }
}

// Theme Logic
function toggleTheme() {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    document.getElementById('theme-btn').innerText = isDark ? '☀️ Light Mode' : '🌙 Dark Mode';
}

function loadTheme() {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        document.body.classList.add('dark-mode');
        document.getElementById('theme-btn').innerText = '☀️ Light Mode';
    }
}

// Modal
function openModal() { modal.classList.remove('hidden'); }
function closeModal() { modal.classList.add('hidden'); }

// --- 9. CHART CONFIG ---
function renderChart() {
    const ctx = document.getElementById('expenseChart').getContext('2d');
    chartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Income', 'Expense'],
            datasets: [{
                data: [0, 0],
                backgroundColor: ['#10b981', '#f43f5e'], // Green & Red
                borderWidth: 0,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom' }
            }
        }
    });
}

function updateChartData(income, expense) {
    if (chartInstance) {
        chartInstance.data.datasets[0].data = [income, expense];
        chartInstance.update();
    }
}

// --- 10. EVENT LISTENERS ---
document.getElementById('transaction-form').addEventListener('submit', addTransaction);

// Run Application
init();