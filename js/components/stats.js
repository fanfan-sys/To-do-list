// 统计信息组件
import { defineComponent } from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js';

export default defineComponent({
    props: ['total', 'completed'],
    template: `
        <div class="stats">
            <span id="totalTasks">总任务: {{ total }}</span>
            <span id="completedTasks">已完成: {{ completed }}</span>
        </div>
    `
});