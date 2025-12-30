// 任务输入组件
import { defineComponent, ref } from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js';

export default defineComponent({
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
            if (taskInput.value) {
                emit('add-task', taskInput.value.value.trim());
                taskInput.value.value = '';
            }
        };
        
        return { taskInput, handleAddTask };
    }
});