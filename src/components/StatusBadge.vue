<script setup>
import { statusText,statusType } from '../utils/format'
defineProps({status:String,label:String})
</script>
<template><el-tag :type="statusType[status]||'info'" effect="dark" round>{{label||statusText[status]||status}}</el-tag></template>
