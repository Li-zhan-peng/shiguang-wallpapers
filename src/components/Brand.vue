<template>
 <router-link to="/" class="brand" aria-label="lumiwall 首页">
  <svg class="brand-mark" viewBox="0 0 42 42" aria-hidden="true">
   <defs>
    <linearGradient id="lumiwall-brand-gradient" x1="0" y1="0" x2="1" y2="1">
     <stop offset="0" stop-color="#45A1FF"/><stop offset="1" stop-color="#0A64D6"/>
    </linearGradient>
   </defs>
   <rect width="42" height="42" rx="12" fill="url(#lumiwall-brand-gradient)"/>
   <path d="M8.5 28.5 16.5 17.5l6 7.2 4.4-4.8 6.6 8.6" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
   <circle cx="28" cy="13.5" r="3" fill="#fff" opacity=".95"/>
   <path d="M9 32.5h24" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".45"/>
  </svg>
  <span>lumiwall</span>
 </router-link>
</template>
