// 分页组件
import { defineComponent } from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js';

export default defineComponent({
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
        
        return { goToPage };
    }
});