<script setup>
import { ref,onMounted,onBeforeUnmount,watch,nextTick } from 'vue'
import * as echarts from 'echarts/core'
import { LineChart,BarChart,PieChart } from 'echarts/charts'
import { GridComponent,TooltipComponent,LegendComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
echarts.use([LineChart,BarChart,PieChart,GridComponent,TooltipComponent,LegendComponent,CanvasRenderer])
const props=defineProps({option:{type:Object,required:true}})
const el=ref()
let chart,observer
function resize(){
 if(!el.value?.clientWidth||!el.value?.clientHeight)return
 if(!chart){chart=echarts.init(el.value);chart.setOption(props.option)}
 else chart.resize()
}
onMounted(async()=>{await nextTick();resize();observer=new ResizeObserver(resize);observer.observe(el.value)})
watch(()=>props.option,()=>{if(chart)chart.setOption(props.option,true);else resize()},{deep:true})
onBeforeUnmount(()=>{observer?.disconnect();chart?.dispose();chart=null})
</script>
<template><div ref="el" class="chart-canvas" role="img" aria-label="数据统计图表"></div></template>