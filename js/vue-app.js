// Vue 3 应用入口文件
const { createApp, defineComponent, ref, reactive, computed, onMounted } = Vue;

// 配置常量
const ITEMS_PER_PAGE = 5;

// 创建Vue应用
const app = createApp(
    defineComponent({
        setup() {
            // 使用Composition API定义响应式数据
            const tasks = ref([]);
            const currentPage = ref(1);
            const taskToDelete = ref(null);
            const selectedTasks = reactive(new Set());
            const showDeleteModal = ref(false);
            const showBatchModal = ref(false);
            const showInfoModal = ref(false);
            const infoModalMessage = ref('');
            const currentBatchModal = ref(null); // 'complete', 'cancel', 'delete'

            // 计算属性
            const totalPages = computed(() => Math.ceil(tasks.value.length / ITEMS_PER_PAGE) || 1);
            const currentPageTasks = computed(() => {
                const startIndex = (currentPage.value - 1) * ITEMS_PER_PAGE;
                const endIndex = startIndex + ITEMS_PER_PAGE;
                return tasks.value.slice(startIndex, endIndex);
            });
            const completedCount = computed(() => tasks.value.filter(task => task.completed).length);

            // 方法
            const loadTasks = () => {
                const savedTasks = localStorage.getItem('tasks');
                if (savedTasks) {
                    tasks.value = JSON.parse(savedTasks);
                }
            };

            const saveTasks = () => {
                localStorage.setItem('tasks', JSON.stringify(tasks.value));
            };

            const addTask = (taskText) => {
                // 验证输入
                if (!taskText.trim()) {
                    showInfoModalHandler('请输入任务内容！');
                    return;
                }
                
                if (taskText.length > 100) {
                    showInfoModalHandler('任务内容不能超过100个字符！');
                    return;
                }
                
                // 检查任务是否已存在
                const isDuplicate = tasks.value.some(task => task.text.toLowerCase() === taskText.toLowerCase());
                if (isDuplicate) {
                    showInfoModalHandler('该任务已存在，请不要添加重复任务！');
                    return;
                }
                
                // 创建新任务
                const newTask = {
                    id: Date.now(),
                    text: taskText.trim(),
                    completed: false,
                    createdAt: new Date().toISOString()
                };
                
                tasks.value.push(newTask);
                saveTasks();
                currentPage.value = Math.ceil(tasks.value.length / ITEMS_PER_PAGE); // 跳转到最后一页
            };

            const toggleTask = (taskId) => {
                const task = tasks.value.find(task => task.id === taskId);
                if (task) {
                    task.completed = !task.completed;
                    saveTasks();
                }
            };

            const showDeleteModalHandler = (taskId) => {
                taskToDelete.value = taskId;
                showDeleteModal.value = true;
            };

            const confirmDeleteTask = () => {
                if (taskToDelete.value) {
                    tasks.value = tasks.value.filter(task => task.id !== taskToDelete.value);
                    saveTasks();
                    taskToDelete.value = null;
                    showDeleteModal.value = false;
                }
            };

            const showBatchCompleteModal = () => {
                currentBatchModal.value = 'complete';
                showBatchModal.value = true;
            };

            const showBatchCancelModal = () => {
                currentBatchModal.value = 'cancel';
                showBatchModal.value = true;
            };

            const showBatchDeleteModal = () => {
                currentBatchModal.value = 'delete';
                showBatchModal.value = true;
            };

            const confirmBatchAction = (action) => {
                if (action === 'delete') {
                    tasks.value = tasks.value.filter(task => !selectedTasks.has(task.id));
                } else {
                    tasks.value.forEach(task => {
                        if (selectedTasks.has(task.id)) {
                            task.completed = action === 'complete';
                        }
                    });
                }
                saveTasks();
                selectedTasks.clear();
                showBatchModal.value = false;
                currentBatchModal.value = null;
            };

            const showInfoModalHandler = (message) => {
                infoModalMessage.value = message;
                showInfoModal.value = true;
            };

            const hideModal = () => {
                showDeleteModal.value = false;
                showBatchModal.value = false;
                showInfoModal.value = false;
                taskToDelete.value = null;
                currentBatchModal.value = null;
            };

            const toggleTaskSelection = (taskId) => {
                if (selectedTasks.has(taskId)) {
                    selectedTasks.delete(taskId);
                } else {
                    selectedTasks.add(taskId);
                }
            };

            const toggleSelectAll = () => {
                if (selectedTasks.size === currentPageTasks.value.length) {
                    // 取消全选
                    selectedTasks.clear();
                } else {
                    // 全选当前页
                    currentPageTasks.value.forEach(task => {
                        selectedTasks.add(task.id);
                    });
                }
            };

            const goToPage = (page) => {
                currentPage.value = page;
                selectedTasks.clear(); // 切换页面时清空选中状态
            };

            // 生命周期钩子
            onMounted(() => {
                loadTasks();
            });

            // 暴露给模板的数据和方法
            return {
                tasks,
                currentPage,
                taskToDelete,
                selectedTasks,
                showDeleteModal,
                showBatchModal,
                showInfoModal,
                infoModalMessage,
                currentBatchModal,
                totalPages,
                currentPageTasks,
                completedCount,
                addTask,
                toggleTask,
                showDeleteModalHandler,
                showInfoModalHandler,
                confirmDeleteTask,
                showBatchCompleteModal,
                showBatchCancelModal,
                showBatchDeleteModal,
                confirmBatchAction,
                hideModal,
                toggleTaskSelection,
                toggleSelectAll,
                goToPage
            };
        }
    })
);

// 注册组件
app.component('app-header', defineComponent({
    template: `
        <header>
            <h1>我的待办事项</h1>
        </header>
    `
}));

app.component('task-input', defineComponent({
    emits: ['add-task'],
    template: `
        <div class="add-task">
            <input 
                id="taskInput"
                type="text" 
                ref="taskInput" 
                placeholder="输入新任务..." 
                @keyup.enter="handleAddTask"
            >
            <button id="addBtn" @click="handleAddTask">添加任务</button>
        </div>
    `,
    setup(props, { emit }) {
        const taskInput = ref(null);
        
        const handleAddTask = () => {
            const taskText = taskInput.value.value;
            if (taskText.trim()) {
                emit('add-task', taskText);
                taskInput.value.value = '';
                taskInput.value.focus();
            }
        };
        
        return {
            taskInput,
            handleAddTask
        };
    }
}));

app.component('task-list', defineComponent({
    props: ['tasks', 'selectedTasks'],
    emits: ['toggle-task', 'toggle-selection', 'delete-task'],
    template: `
        <div class="task-list">
            <h2 v-once>任务列表</h2>
            <div class="task-list-header" v-once>
                <div class="column-select">选择</div>
                <div class="column-complete">完成</div>
                <div class="column-task">任务内容</div>
                <div class="column-action">操作</div>
            </div>
            <transition-group name="task" tag="ul" id="tasks">
                <li v-if="tasks.length === 0" key="no-tasks" class="no-tasks">暂无任务</li>
                <li 
                    v-for="task in tasks" 
                    :key="task.id"
                    class="task-item"
                    :class="{ completed: task.completed }"
                >
                    <div class="task-content">
                        <input 
                            type="checkbox" 
                            class="task-checkbox"
                            :checked="task.completed"
                            @change="toggleTask(task.id)"
                        >
                        <input 
                            type="checkbox" 
                            class="batch-checkbox"
                            :checked="isSelected(task.id)"
                            @change="toggleSelection(task.id)"
                            :data-task-id="task.id"
                        >
                        <span class="task-text">{{ task.text }}</span>
                    </div>
                    <div class="task-actions">
                         <button class="delete-btn" @click="emit('delete-task', task.id)">删除</button>
                      </div>
                </li>
            </transition-group>
        </div>
    `,
    setup(props, { emit }) {
        // 避免直接访问$parent，通过props传递selectedTasks或使用provide/inject
        const isSelected = (taskId) => {
            return props.selectedTasks.has(taskId);
        };

        const toggleTask = (taskId) => {
            emit('toggle-task', taskId);
        };

        const toggleSelection = (taskId) => {
            emit('toggle-selection', taskId);
        };

        return {
            toggleTask,
            toggleSelection,
            isSelected,
            emit
        };
    }
}));

app.component('stats', defineComponent({
    props: ['total', 'completed'],
    template: `
        <div class="stats">
            <span id="totalTasks">总任务: {{ total }}</span>
            <span id="completedTasks">已完成: {{ completed }}</span>
        </div>
    `
}));

app.component('pagination', defineComponent({
    props: ['currentPage', 'totalPages', 'hasTasks'],
    emits: ['page-change'],
    template: `
        <div class="pagination">
            <button 
                id="firstBtn" 
                class="page-btn"
                @click="goToPage(1)"
                :disabled="currentPage === 1 || !hasTasks"
            >
                首页
            </button>
            <button 
                id="prevBtn" 
                class="page-btn"
                @click="goToPage(currentPage - 1)"
                :disabled="currentPage === 1 || !hasTasks"
            >
                上一页
            </button>
            <div class="page-info">
                <span id="currentPage">第 {{ currentPage }} 页</span>
                <span id="totalPages">共 {{ totalPages }} 页</span>
            </div>
            <button 
                id="nextBtn" 
                class="page-btn"
                @click="goToPage(currentPage + 1)"
                :disabled="currentPage === totalPages || !hasTasks"
            >
                下一页
            </button>
            <button 
                id="lastBtn" 
                class="page-btn"
                @click="goToPage(totalPages)"
                :disabled="currentPage === totalPages || !hasTasks"
            >
                尾页
            </button>
        </div>
    `,
    setup(props, { emit }) {
        const goToPage = (page) => {
            emit('page-change', page);
        };

        return {
            goToPage
        };
    }
}));

app.component('batch-actions', defineComponent({
    props: ['selectedCount', 'hasSelected', 'selectedTasks', 'currentPageTasks'],
    emits: ['batch-complete', 'batch-cancel', 'batch-delete', 'toggle-select-all'],
    template: `
        <div 
            id="batchActionsContainer" 
            class="batch-actions-container"
            :style="{ display: hasSelected ? 'flex' : 'none' }"
        >
            <button 
                id="batchCompleteBtn" 
                class="batch-btn batch-complete-btn"
                @click="emit('batch-complete')"
                :disabled="!hasSelected"
            >
                批量完成 ({{ selectedCount }})
            </button>
            <button 
                id="batchCancelBtn" 
                class="batch-btn batch-cancel-btn"
                @click="emit('batch-cancel')"
                :disabled="!hasSelected"
            >
                批量取消 ({{ selectedCount }})
            </button>
            <button 
                id="batchDeleteBtn" 
                class="batch-btn batch-delete-btn"
                @click="emit('batch-delete')"
                :disabled="!hasSelected"
            >
                批量删除 ({{ selectedCount }})
            </button>
            <button 
                id="selectAllBtn" 
                class="batch-btn select-all-btn"
                @click="emit('toggle-select-all')"
            >
                {{ isAllSelected ? '取消全选' : '全选' }}
            </button>
        </div>
    `,
    setup(props, { emit }) {
        const isAllSelected = computed(() => {
            return props.selectedTasks.size === props.currentPageTasks.length;
        });

        return {
            emit,
            isAllSelected
        };
    }
}));

app.component('modals', defineComponent({
    props: ['taskToDelete', 'selectedCount', 'showDeleteModal', 'showBatchModal', 'currentBatchModal', 'showInfoModal', 'infoModalMessage'],
    emits: ['confirm-delete', 'confirm-batch-action', 'cancel-modal'],
    template: `
        <template>
            <!-- 信息提示弹框 -->
            <div 
                id="infoModal" 
                class="modal"
                :style="{ display: showInfoModal ? 'block' : 'none' }"
            >
                <div class="modal-content">
                    <h3>提示</h3>
                    <p>{{ infoModalMessage }}</p>
                    <div class="modal-buttons">
                        <button id="okBtn" class="confirm-btn" @click="emit('cancel-modal')">确定</button>
                    </div>
                </div>
            </div>
            
            <!-- 删除确认弹框 -->
            <div 
                id="deleteModal" 
                class="modal"
                :style="{ display: showDeleteModal ? 'block' : 'none' }"
            >
                <div class="modal-content">
                    <h3>确认删除</h3>
                    <p>确定要删除这个任务吗？</p>
                    <div class="modal-buttons">
                        <button id="cancelBtn" class="cancel-btn" @click="emit('cancel-modal')">取消</button>
                        <button id="confirmBtn" class="confirm-btn" @click="emit('confirm-delete')">删除</button>
                    </div>
                </div>
            </div>
            
            <!-- 批量删除确认弹框 -->
            <div 
                id="batchDeleteModal" 
                class="modal"
                :style="{ display: showBatchModal && currentBatchModal === 'delete' ? 'block' : 'none' }"
            >
                <div class="modal-content">
                    <h3>批量删除确认</h3>
                    <p id="batchDeleteCount">确定要删除选中的 {{ selectedCount }} 个任务吗？</p>
                    <div class="modal-buttons">
                        <button id="cancelBatchBtn" class="cancel-btn" @click="emit('cancel-modal')">取消</button>
                        <button id="confirmBatchBtn" class="confirm-btn" @click="emit('confirm-batch-action', 'delete')">批量删除</button>
                    </div>
                </div>
            </div>
            
            <!-- 批量完成确认弹框 -->
            <div 
                id="batchCompleteModal" 
                class="modal"
                :style="{ display: showBatchModal && currentBatchModal === 'complete' ? 'block' : 'none' }"
            >
                <div class="modal-content">
                    <h3>批量完成确认</h3>
                    <p id="batchCompleteCount">确定要将选中的 {{ selectedCount }} 个任务标记为已完成吗？</p>
                    <div class="modal-buttons">
                        <button id="cancelCompleteBtn" class="cancel-btn" @click="emit('cancel-modal')">取消</button>
                        <button id="confirmCompleteBtn" class="confirm-btn" @click="emit('confirm-batch-action', 'complete')">批量完成</button>
                    </div>
                </div>
            </div>
            
            <!-- 批量取消确认弹框 -->
            <div 
                id="batchCancelModal" 
                class="modal"
                :style="{ display: showBatchModal && currentBatchModal === 'cancel' ? 'block' : 'none' }"
            >
                <div class="modal-content">
                    <h3>批量取消确认</h3>
                    <p id="batchCancelCount">确定要将选中的 {{ selectedCount }} 个任务标记为未完成吗？</p>
                    <div class="modal-buttons">
                        <button id="cancelCancelBtn" class="cancel-btn" @click="emit('cancel-modal')">取消</button>
                        <button id="confirmCancelBtn" class="confirm-btn" @click="emit('confirm-batch-action', 'cancel')">批量取消</button>
                    </div>
                </div>
            </div>
        </template>
    `,
    setup(props, { emit }) {
        return {
            emit
        };
    }
}));

// 挂载应用
const appInstance = app.mount('#app');

// 全局存储应用实例，方便子组件访问
window.$taskApp = appInstance;