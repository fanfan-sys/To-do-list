// Vue 3 应用入口文件 - 切换到开发版本以获取详细错误信息
import { createApp, defineComponent, ref, reactive, computed, onMounted } from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js';

// 导入组件
import AppHeader from './components/app-header.js';
import TaskInput from './components/task-input.js';
import TaskList from './components/task-list.js';
import BatchActions from './components/batch-actions.js';
import Pagination from './components/pagination.js';
import Stats from './components/stats.js';
import Modals from './components/modals.js';

// 配置常量
const ITEMS_PER_PAGE = 5;

// 创建Vue应用
const app = createApp(
    defineComponent({
        template: `
            <div class="container">
                <!-- 页面头部 -->
                <app-header></app-header>
                
                <!-- 任务输入区域 -->
                <main>
                    <task-input @add-task="addTask"></task-input>
                    
                    <!-- 批量操作区域 -->
                    <batch-actions
                        :selected-tasks="selectedTasks"
                        :current-page-tasks="currentPageTasks"
                        @batch-complete="showBatchCompleteModal"
                        @batch-cancel="showBatchCancelModal"
                        @batch-delete="showBatchDeleteModal"
                        @toggle-select-all="toggleSelectAll"
                    ></batch-actions>
                    
                    <!-- 任务列表区域 -->
                    <task-list
                        :tasks="currentPageTasks"
                        :selected-tasks="selectedTasks"
                        @toggle-task="toggleTask"
                        @delete-task="showDeleteModalHandler"
                        @toggle-selection="toggleTaskSelection"
                        @toggle-select-all="toggleSelectAll"
                    ></task-list>
                    
                    <!-- 分页区域 -->
                    <pagination
                        :total-pages="totalPages"
                        :current-page="currentPage"
                        :has-tasks="tasks.length > 0"
                        @go-to-page="goToPage"
                    ></pagination>
                    
                    <!-- 统计信息 -->
                    <stats
                        :total="tasks.length"
                        :completed="completedCount"
                        @clear-completed="clearCompletedTasks"
                    ></stats>
                </main>
                
                <!-- 模态框 -->
                <modals
                    :show-delete-modal="showDeleteModal"
                    :show-batch-modal="showBatchModal"
                    :show-info-modal="showInfoModal"
                    :info-modal-message="infoModalMessage"
                    :selected-tasks="selectedTasks"
                    :current-batch-modal="currentBatchModal"
                    @confirm-delete="confirmDeleteTask"
                    @confirm-batch-action="confirmBatchAction"
                    @cancel-modal="hideModal"
                ></modals>
            </div>
        `,
        setup() {
            // 使用Composition API定义响应式数据
            const tasks = ref([]);
            const currentPage = ref(1);
            const taskToDelete = ref(null);
            const selectedTasks = ref([]); // 使用数组代替Set，确保Vue能正确检测变化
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
                    selectedTasks.value = []; // 清空选中状态
                    
                    // 如果当前页没有任务了，重置到第一页
                    if (tasks.value.length === 0) {
                        currentPage.value = 1;
                    } else {
                        // 重新计算总页数，如果当前页超过总页数，调整到最后一页
                        const newTotalPages = Math.ceil(tasks.value.length / ITEMS_PER_PAGE) || 1;
                        if (currentPage.value > newTotalPages) {
                            currentPage.value = newTotalPages;
                        }
                    }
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
                    tasks.value = tasks.value.filter(task => !selectedTasks.value.includes(task.id));
                    // 如果当前页没有任务了，重置到第一页
                    if (tasks.value.length === 0) {
                        currentPage.value = 1;
                    } else {
                        // 重新计算总页数，如果当前页超过总页数，调整到最后一页
                        const newTotalPages = Math.ceil(tasks.value.length / ITEMS_PER_PAGE) || 1;
                        if (currentPage.value > newTotalPages) {
                            currentPage.value = newTotalPages;
                        }
                    }
                } else {
                    tasks.value.forEach(task => {
                        if (selectedTasks.value.includes(task.id)) {
                            task.completed = action === 'complete';
                        }
                    });
                }
                saveTasks();
                selectedTasks.value = [];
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

            const clearCompletedTasks = () => {
                // 过滤掉已完成的任务
                tasks.value = tasks.value.filter(task => !task.completed);
                saveTasks();
                selectedTasks.value = []; // 清空选中状态
                // 如果当前页没有任务了，重置到第一页
                if (tasks.value.length === 0) {
                    currentPage.value = 1;
                } else {
                    // 重新计算总页数，如果当前页超过总页数，调整到最后一页
                    const newTotalPages = Math.ceil(tasks.value.length / ITEMS_PER_PAGE) || 1;
                    if (currentPage.value > newTotalPages) {
                        currentPage.value = newTotalPages;
                    }
                }
            };

            const toggleTaskSelection = (taskId) => {
                if (selectedTasks.value.includes(taskId)) {
                    // 如果已选中，则移除
                    selectedTasks.value = selectedTasks.value.filter(id => id !== taskId);
                } else {
                    // 如果未选中，则添加
                    selectedTasks.value.push(taskId);
                }
            };

            const toggleSelectAll = () => {
                if (selectedTasks.value.length === currentPageTasks.value.length) {
                    // 取消全选
                    selectedTasks.value = [];
                } else {
                    // 全选当前页
                    selectedTasks.value = currentPageTasks.value.map(task => task.id);
                }
            };

            const goToPage = (page) => {
                currentPage.value = page;
                selectedTasks.value = []; // 切换页面时清空选中状态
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
                goToPage,
                clearCompletedTasks
            };
        }
    })
);

// 注册组件
app.component('app-header', AppHeader);
app.component('task-input', TaskInput);
app.component('task-list', TaskList);
app.component('batch-actions', BatchActions);
app.component('pagination', Pagination);
app.component('stats', Stats);
app.component('modals', Modals);

// 挂载应用（在ES模块环境中，这部分应该在入口文件中执行）
app.mount('#app');