import { defineStore } from 'pinia';
import router from '@/router';
import { authApi, setCorrelationId, ensureCorrelationId } from '@/config/api';
import { useUserStore } from '@/features/users/userStore';
import { startSession, stopSession } from '@/composables/sessionManager';
import defaultProfileImage from '@/assets/icons/user.png';
import { showApiErrorToast } from '@/utils/toastUtils';

function userStore() {
    return useUserStore();
}

async function applyProfileImage(userId) {
    if (!userId) {
        return;
    }
    await userStore().loadProfileImage(userId);
}


export const useAuthStore = defineStore('auth', {
    state: () => ({
        authChecked: false,
    }),
    actions: {
        async login(payload) {
            try {
                const response = await authApi.post('/login', payload);
                if (response.status === 200) {
                    if (!(await this.confirmSessionCookies('login'))) {
                        return false;
                    }
                    setCorrelationId();
                    startSession();
                    await applyProfileImage(userStore().id);
                    return true;
                }
                return false;
            } catch (error) {
                const data = error.response?.data;
                const detail = data?.detail ?? 'Login failed';
                const notificationCode = data?.notificationCode ?? null;
                console.error('Login error:', detail, notificationCode);
                return false;
            }
        },
        async register(payload, image = null) {
            try {
                const response = await authApi.post('/register', payload);
                if (response.status === 201) {
                    const userData = response.data;
                    if (!(await this.confirmSessionCookies('register'))) {
                        return false;
                    }
                    setCorrelationId();
                    startSession();
                    if (image && userData.id) {
                        await userStore().uploadProfileImage(image, userData.id);
                    } else {
                        userStore().setImage(defaultProfileImage);
                    }
                    return true;
                }
                return false;
            } catch (error) {
                const data = error.response?.data;
                const detail = data?.detail ?? 'Registration failed';
                const notificationCode = data?.notificationCode ?? null;
                console.error(detail, notificationCode);
                return false;
            }
        },
        // Login/register responses carry user data even when the browser refuses to store
        // the session cookies (e.g. Safari ITP with a cross-site API), so verify them with a refresh.
        async confirmSessionCookies(action) {
            if (await this.refreshAccessToken()) {
                return true;
            }
            console.error(`Session cookies were not accepted after ${action}`);
            showApiErrorToast('SESSION_NOT_ESTABLISHED');
            return false;
        },
        async refreshAccessToken() {
            try {
                const response = await authApi.post('/refresh', null, {
                    skipAuthRefresh: true,
                    skipErrorToast: true,
                });
                if (response.status === 200) {
                    userStore().setUser(response.data);
                    return true;
                }
                return false;
            } catch (error) {
                console.error('Refresh token failed', error);
                return false;
            }
        },
        async refreshToken() {
            const refreshed = await this.refreshAccessToken();
            if (!refreshed) {
                return false;
            }
            ensureCorrelationId();
            startSession();
            await applyProfileImage(userStore().id);
            return true;
        },
        async logout() {
            try {
                await authApi.post('/logout', null, {
                    skipErrorToast: true,
                });
                const currentRoute = router.currentRoute.value;
                if (currentRoute.meta.requiresAuth) {
                    await router.push('/');
                }
                return true;
            } catch (error) {
                console.error('Logout failed', error);
                return false;
            } finally {
                stopSession();
                userStore().resetUserData();
            }
        },
        async initalizeAuth() {
            try {
                await this.refreshToken();
            } catch {
                console.log('Initialize auth failed');
            } finally {
                this.authChecked = true;
            }
        }
    },
});
