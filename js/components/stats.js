// 统计信息组件
import { defineComponent } from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js';

export default defineComponent({
    props: ['total', 'completed'],
    emits: ['clear-completed'],
    template: `
        <div class="stats">
            <span id="totalTasks">总任务: {{ total }}</span>
            <span id="completedTasks">已完成: {{ completed }}</span>
            <button id="clearCompleted" @click="$emit('clear-completed')" :disabled="completed === 0">删除已完成任务</button>
        </div>
    `
});