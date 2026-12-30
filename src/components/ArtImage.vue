<script setup>
import { ref,watch } from 'vue'
import { imageUrl } from '../utils/assets'
const props=defineProps({src:String,alt:String,eager:Boolean})
const failed=ref(false),loaded=ref(false)
watch(()=>props.src,()=>{failed.value=false;loaded.value=false})
</script>
<template><div class="art-image" :class="{loaded,failed}"><img v-if="imageUrl(src)&&!failed" :src="imageUrl(src)" :alt="alt||''" :loading="eager?'eager':'lazy'" @load="loaded=true" @error="failed=true"/><span v-if="failed||!imageUrl(src)" class="image-fallback">画面暂不可用</span></div></template>
