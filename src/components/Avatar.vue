<script setup>
defineProps({user:Object,size:{type:Number,default:34}})
</script>
<template><span class="avatar" :style="{width:size+'px',height:size+'px',background:user?.color||'#426f75',fontSize:Math.round(size*.42)+'px'}">{{ (user?.nickname||user?.username||'拾').slice(0,1) }}</span></template>