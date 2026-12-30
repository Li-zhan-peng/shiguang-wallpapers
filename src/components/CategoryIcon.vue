<script setup>
import { computed } from 'vue'
const props=defineProps({name:String})
const paths={
 '自然风光':'M2 19 9 7l5 8 3-5 5 9H2Zm4-7 3 2 3-2',
 '城市建筑':'M3 21V9h7v12m0-15h8v15m0-9h4v9M6 12h1m-1 4h1m7-7h1m-1 4h1m-1 4h1M2 21h21',
 '极简主义':'M5 5h14v14H5z M8 16l8-8',
 '科技未来':'M6 6h12v12H6z M9 9h6v6H9z M9 2v4m6-4v4m-6 12v4m6-4v4M2 9h4m-4 6h4m12-6h4m-4 6h4',
 '抽象艺术':'M12 3 22 19H2L12 3Zm0 6 5 8H7l5-8Z',
 '动漫':'M4 7 8 3l4 4 4-4 4 4v10l-8 5-8-5V7Zm4 5h2m4 0h2m-6 5 2 1 2-1',
 '节日':'M3 11h18v4H3z M5 15v7h14v-7M12 11v11m0-11C4 11 5 4 8 4c3 0 4 7 4 7Zm0 0c8 0 7-7 4-7-3 0-4 7-4 7Z',
 '动物':'M6 12 4 4l6 4h4l6-4-2 8 2 4-4 5H8l-4-5 2-4Zm2 2h2m4 0h2m-6 4h4'
}
const path=computed(()=>paths[props.name]||paths['抽象艺术'])
</script>
<template><svg class="category-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="path"/></svg></template>