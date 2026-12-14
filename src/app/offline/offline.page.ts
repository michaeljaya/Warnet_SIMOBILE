import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';
import { ToastController } from '@ionic/angular/lazy';
import { Dexieservice } from '../services/dexie';

@Component({
  selector: 'app-offline',
  templateUrl: './offline.page.html',
  styleUrls: ['./offline.page.scss'],
  standalone: false,
})
export class OfflinePage implements OnInit {
  isOnline: boolean = navigator.onLine;
  cachedProductCount: number = 0;

  constructor(
    private router: Router,
    private dexieService: Dexieservice,
    private cdr: ChangeDetectorRef,
    private toastController: ToastController
  ) { }

  async ngOnInit() {
    await this.cekStatus();
  }

  async ionViewWillEnter() {
    await this.cekStatus();
  }

  //cek status koneksi dan jumlah cache
  async cekStatus() {
    this.isOnline = navigator.onLine;
    const cached = await this.dexieService.ambilCacheProduk();
    this.cachedProductCount = cached.length;
    this.cdr.detectChanges();
  }

  //buka daftar produk dari cache
  bukaProdukCache() {
    this.router.navigate(['/produk']);
  }

  //cek ulang koneksi lalu pindah ke dashboard jika sudah online
  async muatUlang() {
    await this.cekStatus();

    if (this.isOnline) {
      this.router.navigateByUrl('/dashboard', { replaceUrl: true });
    } else {
      const toast = await this.toastController.create({
        message: 'Koneksi masih offline. Periksa Wi-Fi atau data seluler Anda.',
        duration: 2500,
        color: 'warning',
        position: 'top'
      });
      await toast.present();
    }
  }
}