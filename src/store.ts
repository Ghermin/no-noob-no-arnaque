import { reactive, shallowRef } from 'vue';
import { Elm327 } from './obd/elm327';
import { connectBluetooth } from './obd/transport';
import { connectSerial, isWebSerialAvailable } from './obd/serial';
import { connectUsb } from './obd/usb';
import { logLine } from './obd/log';
import { db } from './storage';
import type { Vehicle } from './types';

export type Route =
    | { name: 'home' }
    | { name: 'vehicle'; id: string }
    | { name: 'scan'; vehicleId: string | null }
    | { name: 'report'; vehicleId: string; scanId: string }
    | { name: 'compare'; vehicleId: string; beforeId: string; afterId: string }
    | { name: 'live'; vehicleId: string | null };

export const elm = shallowRef<Elm327 | null>(null);

export const state = reactive({
    route: { name: 'home' } as Route,
    connecting: false,
    connectionError: '',
    vehicles: [] as Vehicle[]
});

const plainRoute = (route: Route): Route => JSON.parse(JSON.stringify(route)) as Route;

// L'écran est dans l'adresse (?page=rapport&vehicule=…&scan=…) : la recharger ou la garder en favori ramène au même
// écran. Les identifiants sont tirés au hasard et n'existent que sur cet appareil : ouverte ailleurs, l'adresse
// ramène à l'accueil. Jamais de plaque, de VIN ni de code défaut dans l'adresse.
export function routeUrl(route: Route): string {
    const p = new URLSearchParams();
    switch (route.name) {
        case 'vehicle':
            p.set('page', 'vehicule');
            p.set('id', route.id);
            break;
        case 'scan':
        case 'live':
            p.set('page', route.name === 'scan' ? 'diagnostic' : 'direct');
            if (route.vehicleId) p.set('vehicule', route.vehicleId);
            break;
        case 'report':
            p.set('page', 'rapport');
            p.set('vehicule', route.vehicleId);
            p.set('scan', route.scanId);
            break;
        case 'compare':
            p.set('page', 'comparaison');
            p.set('vehicule', route.vehicleId);
            p.set('avant', route.beforeId);
            p.set('apres', route.afterId);
            break;
        default:
            break;
    }
    const query = p.toString();
    return location.pathname + (query ? `?${query}` : '');
}

// L'écran que demande l'adresse, si ce qu'elle désigne existe sur cet appareil. Un diagnostic ou des données en
// direct ont besoin d'une connexion en cours : on revient à la fiche du véhicule (ou à l'accueil).
async function routeFromUrl(): Promise<Route> {
    const home: Route = { name: 'home' };
    const p = new URLSearchParams(location.search);
    const page = p.get('page');
    if (!page) return home;
    try {
        const vehicleId = p.get(page === 'vehicule' ? 'id' : 'vehicule');
        if (!vehicleId || !(await db.vehicles()).some((v) => v.id === vehicleId)) return home;
        const vehicle: Route = { name: 'vehicle', id: vehicleId };
        if (page !== 'rapport' && page !== 'comparaison') return vehicle;
        const scans = new Set((await db.scans(vehicleId)).map((s) => s.id));
        const known = (key: string): string | null => {
            const id = p.get(key);
            return id && scans.has(id) ? id : null;
        };
        if (page === 'rapport') {
            const scanId = known('scan');
            return scanId ? { name: 'report', vehicleId, scanId } : vehicle;
        }
        const beforeId = known('avant');
        const afterId = known('apres');
        return beforeId && afterId ? { name: 'compare', vehicleId, beforeId, afterId } : vehicle;
    } catch {
        return home;
    }
}

export function navigate(route: Route, replace = false): void {
    state.route = route;
    if (replace) {
        history.replaceState(plainRoute(route), '', routeUrl(route));
    } else {
        history.pushState(plainRoute(route), '', routeUrl(route));
    }
    window.scrollTo(0, 0);
}

export async function initNavigation(): Promise<void> {
    window.addEventListener('popstate', (event) => {
        state.route = (event.state as Route | null) ?? { name: 'home' };
    });
    const route = await routeFromUrl();
    state.route = route;
    history.replaceState(plainRoute(route), '', routeUrl(route));
}

export async function refreshVehicles(): Promise<void> {
    state.vehicles = await db.vehicles();
}

export async function connect(kind: 'bluetooth' | 'usb'): Promise<boolean> {
    state.connecting = true;
    state.connectionError = '';
    let instance: Elm327 | null = null;
    try {
        await disconnect();
        let transport;
        if (kind === 'usb') {
            transport = isWebSerialAvailable() ? await connectSerial() : await connectUsb();
        } else {
            transport = await connectBluetooth();
        }
        const created = new Elm327(transport);
        instance = created;
        created.onDisconnect(() => {
            if (elm.value === created) elm.value = null;
        });
        await created.initialize();
        elm.value = created;
        return true;
    } catch (e) {
        const error = e as Error;
        logLine('!', `connexion ${kind} échouée : ${error.name}: ${error.message}`);
        state.connectionError = error.name === 'NotFoundError' ? '' : error.message;
        if (instance) await instance.close().catch(() => undefined);
        return false;
    } finally {
        state.connecting = false;
    }
}

export async function disconnect(): Promise<void> {
    const current = elm.value;
    elm.value = null;
    if (current) await current.close();
}
