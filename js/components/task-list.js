// 任务列表组件
import { defineComponent } from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js';

export default defineComponent({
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
                            class="batch-checkbox"
                            :checked="isSelected(task.id)"
                            @change="$emit('toggle-selection', task.id)"
                            :data-task-id="task.id"
                        >
                        <input 
                            type="checkbox" 
                            class="task-checkbox"
                            :checked="task.completed"
                            @change="$emit('toggle-task', task.id)"
                        >
                        <span class="task-text">{{ task.text }}</span>
                    </div>
                    <div class="task-actions">
                         <button class="delete-btn" @click="$emit('delete-task', task.id)">删除</button>
                      </div>
                </li>
            </transition-group>
        </div>
    `,
    setup(props) {
        const isSelected = (taskId) => {
            return props.selectedTasks.includes(taskId);
        };
        
        return { isSelected };
    }
});