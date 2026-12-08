<template>
  <header class="p-3 mb-3 border-bottom">
      <div class="d-flex flex-wrap align-items-center justify-content-center justify-content-lg-start">
        <RouterLink
          to="/"
          class="d-flex align-items-center mb-2 mb-lg-0 me-lg-3 link-body-emphasis text-decoration-none"
        >
        <img :src=mkSandboxLogo alt="MK Sandbox Logo" width="80" height="65">
        </RouterLink>

        <ul class="nav col-12 col-lg-auto me-lg-auto mb-1 justify-content-center mb-md-0">
          <li v-if="userStore.hasRole(ROLES.ADMIN)">
            <RouterLink to="/users" class="header-nav-link px-2" :class="{ 'header-nav-link--active': route.path === '/users' }">
              {{ t('USERS') }}
            </RouterLink>
          </li>
          <li>
            <RouterLink to="/crypto" class="header-nav-link px-2" :class="{ 'header-nav-link--active': route.path === '/crypto' }">
              {{ t('CRYPTO.VALUE') }}
            </RouterLink>
          </li>
        </ul>

        <form class="col-12 col-lg-auto mb-3 mb-lg-0 me-lg-3" role="search" @submit.prevent>
          <input
            type="search"
            class="form-control"
            :placeholder="`${ t('SEARCH')}...`"
            :aria-label="`${ t('SEARCH')}...`"
          >
        </form>

        <div v-if="isAuthenticated" class="dropdown text-end">
          <a
            href="#"
            class="d-block link-body-emphasis text-decoration-none dropdown-toggle"
            data-bs-toggle="dropdown"
            aria-expanded="false"
            @click.prevent
          >
            <img
              :src="displayImage"
              alt="Profile"
              style="object-fit: cover"
              width="40"
              height="40"
              class="rounded-circle"
              @error="imageFailed = true"
            >
          </a>
          <ul class="dropdown-menu text-small">
            <li>
              <RouterLink class="dropdown-item" :to="`/user-profile/${userStore.id}`">
                {{ t('PROFILE') }}
              </RouterLink>
            </li>
            <li><hr class="dropdown-divider"></li>
            <li><a class="dropdown-item" @click.prevent="handleLogout">{{ t('SIGN_OUT') }}</a></li>
          </ul>
        </div>
        <div v-else>
          <RouterLink to="/login">
            <HeaderLoginButton :label="`${t('LOGIN')}`"/>
          </RouterLink>
        </div>
        <div class="dropdown">
          <HeaderLoginButton class="btn dropdown-toggle" type="button" :label="currentLanguageValue" data-bs-toggle="dropdown" aria-expanded="false"/>
          
          <ul class="dropdown-menu">
            <li><a class="dropdown-item" @click="setLocale(Language.ENG)">ENG</a></li>
            <li><a class="dropdown-item" @click="setLocale(Language.EST)">EST</a></li>
          </ul>
        </div>
      </div>
  </header>
</template>

<script setup>
import { RouterLink, useRoute } from 'vue-router'
import mkSandboxLogo from '@/assets/mk-sandbox-icon.svg'
import { useUserStore } from '@/features/users/userStore';
import { useAuthStore } from '@/features/auth/authStore';
import { computed, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import HeaderLoginButton from '@/components/buttons/HeaderLoginButton.vue';
import defaultProfileImage from '@/assets/icons/user.png';
import { useI18n } from 'vue-i18n';
import { Language } from '@/constants/enums.js';
import { ROLES, LOCALE_STORAGE_KEY } from '@/constants/constants.js'

const { t, locale } = useI18n()

const route = useRoute();

const userStore = useUserStore();
const authStore = useAuthStore();

const isAuthenticated = computed(() => userStore.isAuthenticated);

const handleLogout = async () => {
  await authStore.logout();
}

const { image: profileImage } = storeToRefs(userStore);
const imageFailed = ref(false);

const displayImage = computed(() => {
  if (imageFailed.value || !profileImage.value) {
    return defaultProfileImage;
  }
  return profileImage.value;
});

watch(profileImage, () => {
    imageFailed.value = false;
});

const currentLanguageValue = computed(() => locale.value)

const setLocale = (lang) => {
  console.log(currentPath)
  locale.value = lang
  localStorage.setItem(LOCALE_STORAGE_KEY, lang)
}

</script>


<style scoped>
.dropdown {
  margin-left: 1rem;
}

.dropdown-menu {
  color: #000000;
  border: solid .1px #000000;
  border-radius: .375rem;
  background-color: rgba(255, 255, 255, 0.5);
  min-width: 2rem;
  margin-right: 0.5rem;
}

.dropdown-item:hover {
  cursor: pointer;
}

.header-nav-link {
  display: inline-block;
  text-decoration: none;
  color: var(--text-h);
}

.header-nav-link--active {
  color: white;
  border-bottom: double white 1px;
}

@media (prefers-reduced-motion: no-preference) {
  .header-nav-link {
    transition: color 0.2s ease, transform 0.4s ease;
  }

  .header-nav-link:hover {
    transform: translateY(-1px) scale(1.2);
  }
}
</style>