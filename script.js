import { fetchJson } from './utility.js';

const page_view = document.getElementById('current-page');
let current_page_number = 0;
const templates = [...document.querySelectorAll('template')];

let occupationSalaryMap = new Map();
let careersLoaded = false;
let currentAnnualSalary = 0;

const formatter = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
});

//Output Elements
const netIncomeEl = document.getElementById('net-income');
const taxesEl = document.getElementById('taxes');
const studentLoansEl = document.getElementById('student-loans');
const housingEl = document.getElementById('housing');
const essentialsEl = document.getElementById('essentials');
const lifestyleEl = document.getElementById('lifestyle');
const futureProofEl = document.getElementById('future-proofing');

//Section Item Storage

const sectionItems = {
    'student-loan': [],
    'housing': [],
    'essentials': [],
    'lifestyle': [],
    'future-proofing': []
};

const sectionOutputMap = {
    'student-loan': studentLoansEl,
    'housing': housingEl,
    'essentials': essentialsEl,
    'lifestyle': lifestyleEl,
    'future-proofing': futureProofEl
};

const presetOptions = {
    'student-loan': [
        'Federal Loan', 'Private Loan', 'Parent PLUS Loan', 'Refinanced Loan'
    ],
    'housing': [
        'Rent', 'Mortgage', 'Electricity', 'Water', 'Gas', 'Internet', 'Renters Insurance', 'HOA Fee'
    ],
    'essentials': [
        'Groceries', 'Phone Bill', 'Transportation', 'Gas (Car)', 'Car Insurance', 'Health Insurance', 'Medications', 'Clothing'
    ],
    'lifestyle': [
        'Dining Out', 'Streaming Services', 'Gym Membership', 'Hobbies', 'Travel', 'Entertainment', 'Subscriptions', 'Personal Care'
    ],
    'future-proofing': [
        'Emergency Fund', '401(k)', 'Roth IRA', 'Savings Account', 'Investments', 'Life Insurance', 'Debt Payoff'
    ]
};

//Chart Colors
const chartColors = {
    taxes: '#535353',
    studentLoan: '#940000',
    housing: '#1D84AC',
    essentials: '#3BB255',
    lifestyle: '#BFB21E',
    futureProofing: '#6B13B9',
    remaining: '#0054A4'
};

//Create Chart
let budgetChart = null;

function initChart() {
    const canvas = document.getElementById('budget-chart');
    if (!canvas || !window.Chart) return;
    if (budgetChart) {
        budgetChart.destroy();
        budgetChart = null;
    };
    budgetChart = new Chart(canvas, {
        type: 'pie',
        data: {
            labels: ['Taxes', 'Student Loans', 'Housing', 'Essentials', 'Lifestyle', 'Future-Proofing', 'Remaining'],
            datasets: [{
                data: [0, 0, 0, 0, 0, 0, 0],
                backgroundColor: Object.values(chartColors),
                borderWidth: 2,
                borderColor: '#ffffff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: (ctx) => {
                            const val = ctx.parsed;
                            const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                            const pct = total > 0 ? ((val / total) * 100).toFixed(1) : 0;
                            return ` ${formatter.format(val)}  (${pct}%)`;
                        }
                    }
                }
            }
        }
    });
};

//Update Chart
function updateChart() {
    if (!budgetChart || !currentAnnualSalary) return;
    const annualTax = calculateAnnualTax(currentAnnualSalary);
    const monthlyTax = annualTax / 12;
    const monthlyNet = (currentAnnualSalary - annualTax) / 12;
    const sectionTotals = {
        'student-loan': sectionItems['student-loan'].reduce((s, i) => s + i.cost, 0),
        'housing': sectionItems['housing'].reduce((s, i) => s + i.cost, 0),
        'essentials': sectionItems['essentials'].reduce((s, i) => s + i.cost, 0),
        'lifestyle': sectionItems['lifestyle'].reduce((s, i) => s + i.cost, 0),
        'future-proofing': sectionItems['future-proofing'].reduce((s, i) => s + i.cost, 0)
    };
    const totalExpenses = Object.values(sectionTotals).reduce((a, b) => a + b, 0);
    const remaining = Math.max(0, monthlyNet - totalExpenses);
    budgetChart.data.datasets[0].data = [
        monthlyTax,
        sectionTotals['student-loan'],
        sectionTotals['housing'],
        sectionTotals['essentials'],
        sectionTotals['lifestyle'],
        sectionTotals['future-proofing'],
        remaining
    ];

    budgetChart.update();
};

//Tax Calculator
function calculateAnnualTax(annualSalary) {
    let medicareTax = annualSalary * .0145;
    let socialSecurityTax = annualSalary * .062;
    let stateTax = annualSalary * .04;
    let taxTotal = medicareTax + socialSecurityTax + stateTax;
    if (annualSalary <= 12400) {
        return annualSalary * 0.10 + taxTotal;
    } else if (annualSalary <= 50400) {
        return 1240 + (annualSalary - 12400) * 0.12 + taxTotal;
    } else {
        return 5800 + (annualSalary - 50400) * 0.22 + taxTotal;
    };
};

//Calculate and Update Net Income
function updateNetIncome() {
    if (!currentAnnualSalary) return;
    const annualTax = calculateAnnualTax(currentAnnualSalary);
    const monthlyAfterTax = (currentAnnualSalary - annualTax) / 12;
    const totalExpenses = Object.values(sectionItems).flat().reduce((sum, item) => sum + item.cost, 0);
    const remaining = monthlyAfterTax - totalExpenses;
    netIncomeEl.textContent = formatter.format(remaining);
    netIncomeEl.classList.remove('positive', 'zero', 'negative');
    if (remaining > 0) {
        netIncomeEl.classList.add('positive');
    } else if (remaining === 0) {
        netIncomeEl.classList.add('zero');
    } else {
        netIncomeEl.classList.add('negative');
    };
};

//Update section total in output panel and in-page display
function updateSectionTotal(sectionKey) {
    const total = sectionItems[sectionKey].reduce((sum, item) => sum + item.cost, 0);
    const outputEl = sectionOutputMap[sectionKey];
    if (outputEl) {
        outputEl.textContent = formatter.format(total);
    };
    const totalEl = page_view.querySelector('.section-total-amount');
    if (totalEl) {
        totalEl.textContent = formatter.format(total);
    };

    updateNetIncome();
    updateChart();
}


//Render item list
function renderItemList(sectionKey) {
    const listEl = page_view.querySelector('.item-list');
    if (!listEl) return;
    listEl.innerHTML = '';
    sectionItems[sectionKey].forEach((item, index) => {
        const row = document.createElement('div');
        row.className = 'item-row';
        row.innerHTML = `
            <span class="item-name">${item.name}</span>
            <span class="item-cost">${formatter.format(item.cost)}</span>
            <button class="remove-btn" data-index="${index}">✕</button>
        `;
        row.querySelector('.remove-btn').addEventListener('click', () => {
            sectionItems[sectionKey].splice(index, 1);
            renderItemList(sectionKey);
            updateSectionTotal(sectionKey);
        });
        listEl.appendChild(row);
    });
};

//Input/List Creator
function initItemPage(sectionKey, title) {
    const datalistId = `${sectionKey}-presets`;
    page_view.innerHTML = `
        <h3>${title}</h3>
        <div class="item-entry">
            <input
                class="item-name-input"
                list="${datalistId}"
                placeholder="Select or type an item…"
                autocomplete="off"
            />
            <datalist id="${datalistId}">
                ${presetOptions[sectionKey].map(p => `<option value="${p}">`).join('')}
            </datalist>
            <div class="cost-row">
                <input
                    class="item-cost-input"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="$ Cost"
                />
                <button class="add-btn">Add</button>
            </div>
        </div>
        <div class="item-list"></div>
        <div class="section-total">
            Total: <span class="section-total-amount">${formatter.format(sectionItems[sectionKey].reduce((s, i) => s + i.cost, 0))}</span>
        </div>
    `;
    renderItemList(sectionKey);
    const nameInput = page_view.querySelector('.item-name-input');
    const costInput = page_view.querySelector('.item-cost-input');
    const addBtn = page_view.querySelector('.add-btn');
    addBtn.addEventListener('click', () => {
        const name = nameInput.value.trim();
        const cost = parseFloat(costInput.value);
        if (!name) { nameInput.focus(); return; }
        if (isNaN(cost) || cost < 0) { costInput.focus(); return; }
        sectionItems[sectionKey].push({ name, cost });
        renderItemList(sectionKey);
        updateSectionTotal(sectionKey);
        nameInput.value = '';
        costInput.value = '';
        nameInput.focus();
    });
    costInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            addBtn.click();
        };
    });
};

//Render Page
function render_page() {
    switch (current_page_number) {
        case 0:
            page_view.replaceChildren(templates[0].content.cloneNode(true));
            initCareerPage();
            break;
        case 1: initItemPage('student-loan', 'Student Loan:'); break;
        case 2: initItemPage('housing', 'Housing:'); break;
        case 3: initItemPage('essentials', 'Essentials:'); break;
        case 4: initItemPage('lifestyle', 'Lifestyle:'); break;
        case 5: initItemPage('future-proofing', 'Future-Proofing:'); break;
    };
};

//Initialize Career Page
async function initCareerPage() {
    const selectElement = page_view.querySelector('#job-selector');
    const grossIncomeSpan = page_view.querySelector('#gross-income');
    if (!careersLoaded) {
        try {
            const users = await fetchJson('https://eecu-data-server.vercel.app/data');
            users.forEach(user => {
                occupationSalaryMap.set(user["Occupation"], user["Salary"]);
                selectElement.add(new Option(user["Occupation"], user["Occupation"]));
            });
            careersLoaded = true;
        } catch (error) {
            console.error('Error loading careers:', error);
            grossIncomeSpan.textContent = 'Failed to load';
            return;
        };
    } else {
        occupationSalaryMap.forEach((_, occupation) => {
            selectElement.add(new Option(occupation, occupation));
        });
    };
    selectElement.addEventListener('change', () => {
        const salary = occupationSalaryMap.get(selectElement.value);
        grossIncomeSpan.textContent = salary ? formatter.format(salary) : 'Gross Income';
        if (salary) {
            currentAnnualSalary = salary;
            const annualTax = calculateAnnualTax(salary);
            taxesEl.textContent = formatter.format(annualTax / 12);

            updateNetIncome();
            updateChart();
        }
    });
};

//Navigation
function next_page() {
    if (current_page_number >= templates.length - 1) return;
    current_page_number++;
    const page = document.getElementById(`visible-page-${current_page_number + 1}`);
    page.classList.add('blue');
    page.classList.remove('sky-blue');
    const pageTab = document.getElementById(`line-${current_page_number + 1}`);
    if (pageTab) {
        pageTab.classList.add('half');
        pageTab.classList.remove('none');
    };
    document.getElementById(`line-${current_page_number}`).classList.replace('half', 'full');

    render_page();
}

function back_page() {
    if (current_page_number <= 0) return;
    const page = document.getElementById(`visible-page-${current_page_number + 1}`);
    page.classList.add('sky-blue');
    page.classList.remove('blue');
    const pageTab = document.getElementById(`line-${current_page_number + 1}`);
    if (pageTab) {
        pageTab.classList.add('none');
        pageTab.classList.remove('half');
    };
    document.getElementById(`line-${current_page_number}`).classList.replace('full', 'half');
    current_page_number--;
    render_page();
};

document.querySelector('.next').addEventListener('click', next_page);
document.querySelector('.back').addEventListener('click', back_page);

//Init
initChart();
render_page();