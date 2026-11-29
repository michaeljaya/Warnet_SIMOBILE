import { Component, ChangeDetectorRef, OnDestroy, OnInit } from '@angular/core'; // tambah ChangeDetectorRef, OnInit, OnDestroy
import { Router } from '@angular/router';
import { ToastController } from '@ionic/angular/lazy'; // toast notifikasi perubahan koneksi
import { defineCustomElements } from '@ionic/pwa-elements/loader'; // agar kamera Capacitor tampil di web/PWA
import { ProductService } from './services/product'; // untuk sync otomatis saat online
import { Dexieservice } from './services/dexie'; // cek cache produk saat boot offline

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: false,
})
export class AppComponent implements OnInit, OnDestroy {
  // state splash screen dan status jaringan
  showSplash: boolean = true;
  isOffline: boolean = !navigator.onLine;

  private onlineListener = () => this.saatKoneksiOnline();
  private offlineListener = () => this.saatKoneksiOffline();

  constructor(
    private router: Router,
    private cdr: ChangeDetectorRef, 
    private toastController: ToastController, 
    private productService: ProductService, 
    private dexieService: Dexieservice 
  ) {
    // aktifkan UI web component untuk Capacitor Camera
    defineCustomElements(window);

    // muat preferensi tema gelap/terang dari Local Storage saat app dibuka
    const savedDark = localStorage.getItem('simobile_dark_mode');
    if (savedDark === 'true') {
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark');
    }
  }

  // pasang listener jaringan, tampilkan splash 1.5 detik, dan cek kondisi offline total
  async ngOnInit() {
    window.addEventListener('online', this.onlineListener);
    window.addEventListener('offline', this.offlineListener);

    setTimeout(async () => {
      this.showSplash = false;

      if (!navigator.onLine) {
        const cached = await this.dexieService.ambilCacheProduk();
        if (cached.length === 0) {
          this.router.navigate(['/offline']);
        }
      }
      this.cdr.detectChanges();
    }, 1500);
  }

  ngOnDestroy() {
    window.removeEventListener('online', this.onlineListener);
    window.removeEventListener('offline', this.offlineListener);
  }

  // jalankan sinkronisasi otomatis begitu internet kembali tersedia
  private async saatKoneksiOnline() {
    this.isOffline = false;
    this.productService.aturStatusOnline(true);
    this.cdr.detectChanges();

    const syncedCount = await this.productService.sinkronkanAntreanDanCache();
    const toast = await this.toastController.create({
      message: syncedCount > 0
        ? `Koneksi tersambung! ${syncedCount} produk offline berhasil disinkronkan ke server.`
        : 'Koneksi internet kembali tersedia. Data produk diperbarui otomatis.',
      duration: 3000,
      color: 'success',
      position: 'top'
    });
    await toast.present();
  }

  // tampilkan pemberitahuan saat koneksi internet terputus
  private async saatKoneksiOffline() {
    this.isOffline = true;
    this.productService.aturStatusOnline(false);
    this.cdr.detectChanges();

    const toast = await this.toastController.create({
      message: 'Koneksi terputus. Beralih ke Mode Offline (IndexedDB Cache).',
      duration: 3000,
      color: 'warning',
      position: 'top'
    });
    await toast.present();
  }
}
