// --- Firebase Initialization ---
firebase.initializeApp(firebaseConfig);
const db = firebase.database();
const tasksRef = db.ref('tasks');

document.addEventListener('DOMContentLoaded', () => {
    console.log('AI Smart To-Do App initialized with Firebase (Legacy Compat).');

    // --- State Management ---
    let tasks = [];
    let currentCategory = 'all';
    let searchQuery = '';

    // --- Timer State ---
    let timerInterval = null;
    let timerSeconds = 25 * 60;
    let isTimerRunning = false;

    // --- DOM Elements ---
    const taskInput = document.getElementById('task-input');
    const addTaskBtn = document.getElementById('add-task-btn');
    const taskList = document.getElementById('task-list');
    const navItems = document.querySelectorAll('.nav-item');
    const categoryTitle = document.getElementById('category-title');
    const taskCount = document.getElementById('task-count');
    const searchInput = document.getElementById('search-input');
    const currentDate = document.getElementById('current-date');
    const sortSelect = document.getElementById('sort-select');

    // Timer Elements
    const timerDisplay = document.getElementById('timer-display');
    const timerStartBtn = document.getElementById('timer-start-btn');
    const timerResetBtn = document.getElementById('timer-reset-btn');

    // --- AI Categorization Logic ---
    const categoryKeywords = {
        Health: ['water', 'gym', 'workout', 'doctor', 'meditation', 'sleep', 'fruit', 'run', 'exercise', 'pill', 'health', 'yoga', 'apple', 'diet'],
        Sports: ['football', 'cricket', 'match', 'game', 'practice', 'coach', 'stadium', 'ball', 'tennis', 'sports', 'cycling', 'swim'],
        Household: ['clean', 'dish', 'laundry', 'fix', 'grocery', 'cook', 'mop', 'bulb', 'rent', 'bill', 'house', 'cleaning', 'market'],
        Work: ['meeting', 'email', 'project', 'deadline', 'call', 'report', 'code', 'presentation', 'zoom', 'office', 'work', 'task'],
        Personal: ['hobby', 'read', 'movie', 'gift', 'call mom', 'party', 'journal', 'trip', 'relax', 'friend', 'date', 'vacation']
    };

    const categoryStickers = {
        Health: '🥗',
        Sports: '⚽',
        Household: '🏠',
        Work: '💻',
        Personal: '✨'
    };

    function autoCategorize(text) {
        text = text.toLowerCase();
        for (const [category, keywords] of Object.entries(categoryKeywords)) {
            if (keywords.some(keyword => text.includes(keyword))) {
                return category;
            }
        }
        return 'Personal';
    }

    // --- UI Initialization ---
    function updateDate() {
        if (!currentDate) return;
        const options = { weekday: 'long', month: 'short', day: 'numeric' };
        currentDate.textContent = new Date().toLocaleDateString('en-US', options);
    }

    function updateTimerDisplay() {
        if (!timerDisplay) return;
        const mins = Math.floor(timerSeconds / 60);
        const secs = timerSeconds % 60;
        timerDisplay.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }

    updateDate();
    updateTimerDisplay();

    // --- Firebase Sync ---
    tasksRef.on('value', (snapshot) => {
        const data = snapshot.val();
        tasks = [];
        if (data) {
            Object.keys(data).forEach(key => {
                tasks.push({
                    firebaseId: key,
                    ...data[key]
                });
            });
        }
        renderTasks();
    });

    // --- Task Operations ---
    function addTask() {
        const text = taskInput.value.trim();
        if (!text) return;

        const category = autoCategorize(text);
        const newTask = {
            text: text,
            category: category,
            completed: false,
            createdAt: new Date().toISOString()
        };

        tasksRef.push(newTask).then(() => {
            taskInput.value = '';
        }).catch(err => {
            console.error("Error adding task:", err);
            alert("Failed to add task to database.");
        });
    }

    function toggleTask(task) {
        const itemRef = db.ref(`tasks/${task.firebaseId}`);
        const updatedTask = { ...task, completed: !task.completed };
        delete updatedTask.firebaseId;

        itemRef.set(updatedTask);
    }

    function deleteTask(firebaseId) {
        const itemRef = db.ref(`tasks/${firebaseId}`);
        itemRef.remove();
    }

    // --- Timer Logic ---
    function toggleTimer() {
        if (isTimerRunning) pauseTimer();
        else startTimer();
    }

    function startTimer() {
        if (isTimerRunning) return;
        isTimerRunning = true;
        if (timerStartBtn) timerStartBtn.innerHTML = '<i class="fas fa-pause"></i>';
        timerInterval = setInterval(() => {
            if (timerSeconds > 0) {
                timerSeconds--;
                updateTimerDisplay();
            } else {
                clearInterval(timerInterval);
                isTimerRunning = false;
                if (timerStartBtn) timerStartBtn.innerHTML = '<i class="fas fa-play"></i>';
                alert('Focus session complete!');
                resetTimer();
            }
        }, 1000);
    }

    function pauseTimer() {
        isTimerRunning = false;
        clearInterval(timerInterval);
        if (timerStartBtn) timerStartBtn.innerHTML = '<i class="fas fa-play"></i>';
    }

    function resetTimer() {
        pauseTimer();
        timerSeconds = 25 * 60;
        updateTimerDisplay();
    }

    // --- Rendering ---
    function renderTasks() {
        if (!taskList) return;

        let filteredTasks = [...tasks];

        if (currentCategory !== 'all') {
            filteredTasks = filteredTasks.filter(task => task.category === currentCategory);
        }

        if (searchQuery) {
            filteredTasks = filteredTasks.filter(task =>
                task.text.toLowerCase().includes(searchQuery.toLowerCase())
            );
        }

        const sortValue = sortSelect ? sortSelect.value : 'newest';
        if (sortValue === 'newest') {
            filteredTasks.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        } else {
            filteredTasks.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        }

        taskList.innerHTML = '';

        if (filteredTasks.length === 0) {
            taskList.innerHTML = `
                <div class="empty-state" style="text-align: center; padding: 3rem; color: var(--text-muted); opacity: 0.5;">
                    <i class="fas fa-clipboard-list" style="font-size: 4rem; margin-bottom: 1rem;"></i>
                    <p>Your list is clear!</p>
                </div>
            `;
        }

        filteredTasks.forEach(task => {
            const taskEl = document.createElement('div');
            taskEl.className = `task-item ${task.completed ? 'completed' : ''}`;
            taskEl.dataset.id = task.firebaseId;
            taskEl.innerHTML = `
                <div class="checkbox"></div>
                <div class="task-content">
                    <div class="task-header-row">
                        <span class="task-sticker">${categoryStickers[task.category] || '📝'}</span>
                        <div class="task-text">${escapeHTML(task.text)}</div>
                    </div>
                    <div class="task-meta">
                        <span class="category-tag ${task.category}">
                            <i class="${getCategoryIcon(task.category)}"></i>
                            ${task.category}
                        </span>
                        <span>${formatDate(task.createdAt)}</span>
                    </div>
                </div>
                <button class="delete-btn" title="Delete Task">
                    <i class="fas fa-trash-alt"></i>
                </button>
            `;

            // Click anywhere on task to toggle, except delete button
            taskEl.addEventListener('click', (e) => {
                if (!e.target.closest('.delete-btn')) {
                    toggleTask(task);
                }
            });

            taskEl.querySelector('.delete-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                deleteTask(task.firebaseId);
            });

            taskList.appendChild(taskEl);
        });

        // Update Stats
        if (taskCount) {
            const remainingCount = tasks.filter(t => !t.completed).length;
            taskCount.textContent = remainingCount;
        }
        if (categoryTitle) {
            categoryTitle.textContent = currentCategory === 'all' ? 'All Tasks' : currentCategory;
        }
    }

    // --- Helper Functions ---
    function formatDate(dateStr) {
        try {
            const date = new Date(dateStr);
            return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        } catch (e) {
            return '--:--';
        }
    }

    function getCategoryIcon(cat) {
        const icons = {
            Health: 'fas fa-heartbeat',
            Sports: 'fas fa-running',
            Household: 'fas fa-home',
            Work: 'fas fa-briefcase',
            Personal: 'fas fa-user'
        };
        return icons[cat] || 'fas fa-tasks';
    }

    function escapeHTML(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    // --- Event Listeners ---
    if (addTaskBtn) addTaskBtn.addEventListener('click', addTask);
    if (taskInput) taskInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addTask();
    });

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            navItems.forEach(i => i.classList.remove('active'));
            item.classList.add('active');
            currentCategory = item.getAttribute('data-category');
            renderTasks();
        });
    });

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            searchQuery = e.target.value;
            renderTasks();
        });
    }

    if (sortSelect) sortSelect.addEventListener('change', renderTasks);
    if (timerStartBtn) timerStartBtn.addEventListener('click', toggleTimer);
    if (timerResetBtn) timerResetBtn.addEventListener('click', resetTimer);
});

