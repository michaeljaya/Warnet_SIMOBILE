import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController, LoadingController } from '@ionic/angular/lazy';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { ProductService } from '../services/product';

@Component({
  selector: 'app-produkform',
  templateUrl: './produkform.page.html',
  styleUrls: ['./produkform.page.scss'],
  standalone: false,
})
export class ProdukformPage implements OnInit {
  nama: string = '';
  gambar: string = '';
  kategori: string = '';
  hargaBeli: number = 0;
  hargaJual: number = 0;
  stok: number = 0;
  deskripsi: string = '';

  imageType: string = 'URL';
  base64: string = '';
  cameraError: string = '';
  isSaving: boolean = false;

  //cek apakah semua input form sudah valid
  get namaValid(): boolean { return this.nama.trim().length >= 3; }
  get kategoriValid(): boolean { return this.kategori.length > 0; }
  get hargaBeliValid(): boolean { return this.hargaBeli > 0; }
  get hargaJualValid(): boolean { return this.hargaJual > 0; }
  get stokValid(): boolean { return this.stok >= 0; }
  get deskripsiValid(): boolean { return this.deskripsi.trim().length > 0; }
  get formValid(): boolean {
    return this.namaValid && this.kategoriValid && this.hargaBeliValid
      && this.hargaJualValid && this.stokValid && this.deskripsiValid;
  }

  constructor(
    private productService: ProductService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private alertCtrl: AlertController,
    private loadingCtrl: LoadingController
  ) { }

  ngOnInit() { }

  //cek izin kamera lalu ambil foto
  async ambilFoto(sourceType: 'camera' | 'gallery' = 'camera') {
    this.cameraError = '';

    try {
      try {
        const perm = await Camera.checkPermissions();
        if (sourceType === 'camera' && perm.camera === 'denied') {
          const req = await Camera.requestPermissions({ permissions: ['camera'] });
          if (req.camera === 'denied') {
            await this.tampilkanErrorIzinKamera('Izin akses kamera ditolak oleh pengguna. Aktifkan izin kamera pada pengaturan browser/HP atau gunakan Link URL.');
            return;
          }
        }
      } catch {
        
      }

      const image = await Camera.getPhoto({
        quality: 60,
        allowEditing: false,
        resultType: CameraResultType.Base64,
        source: sourceType === 'camera' ? CameraSource.Camera : CameraSource.Photos,
      });

      if (image && image.base64String) {
        const format = image.format || 'png';
        this.base64 = `data:image/${format};base64,${image.base64String}`;
        this.cdr.detectChanges();
      }
    } catch (err: any) {
      const msg = (err?.message || '').toLowerCase();
      if (msg.includes('denied') || msg.includes('permission') || msg.includes('notallowederror')) {
        await this.tampilkanErrorIzinKamera(
          'Akses kamera ditolak! Anda tetap bisa memakai pilihan "Link URL" atau mengizinkan akses kamera di pengaturan.'
        );
      } else if (msg.includes('cancel')) {
        this.cameraError = 'Pengambilan foto dibatalkan.';
      } else {
        await this.tampilkanErrorIzinKamera('Kamera tidak tersedia atau gagal dibuka: ' + (err?.message || 'Error tidak diketahui'));
      }
      this.cdr.detectChanges();
    }
  }

  private async tampilkanErrorIzinKamera(pesan: string) {
    this.cameraError = pesan;
    const alert = await this.alertCtrl.create({
      header: 'Akses Kamera Ditolak / Gagal',
      message: pesan,
      buttons: [
        {
          text: 'Gunakan Link URL',
          handler: () => {
            this.imageType = 'URL';
            this.cdr.detectChanges();
          }
        },
        { text: 'Tutup', role: 'cancel' }
      ]
    });
    await alert.present();
  }

  //simpan offline atau upload foto dulu lalu kirim
  async simpanProduk() {
    if (!this.formValid || this.isSaving) return;

    this.isSaving = true;
    const loading = await this.loadingCtrl.create({
      message: 'Menyimpan produk ke server...'
    });
    await loading.present();

    if (!navigator.onLine) {
      const localImage = this.imageType === 'Camera' ? this.base64 : this.gambar;
      await this.productService.simpanAntreanProdukOffline({
        name: this.nama.trim(),
        image: localImage,
        category: this.kategori,
        buyPrice: Number(this.hargaBeli),
        sellPrice: Number(this.hargaJual),
        stock: Number(this.stok),
        description: this.deskripsi.trim(),
        createdAt: new Date().toISOString()
      });
      await loading.dismiss();
      this.isSaving = false;

      const offlineAlert = await this.alertCtrl.create({
        header: 'Disimpan di Antrean Offline',
        message: 'Koneksi sedang terputus. Produk disimpan di IndexedDB dan akan disinkronkan otomatis ke server saat internet kembali.',
        buttons: [{ text: 'OK', handler: () => { this.aturUlangForm(); this.router.navigate(['/produk']); } }]
      });
      await offlineAlert.present();
      return;
    }

    if (this.imageType === 'Camera' && this.base64) {
      this.productService.unggahGambar(this.nama.trim(), this.base64).subscribe({
        next: (uploadRes: any) => {
          if (uploadRes && uploadRes.result === 'success') {
            this.kirimDataProduk(uploadRes.url, loading);
          } else {
            this.gagalSimpan(loading, uploadRes?.message || 'Gagal mengunggah foto ke server.');
          }
        },
        error: () => {
          this.gagalSimpan(loading, 'Gagal menghubungi endpoint upload_image.php.');
        }
      });
    } else {
      this.kirimDataProduk(this.gambar.trim(), loading);
    }
  }

  //kirim data produk ke server
  private kirimDataProduk(finalImageUrl: string, loading: HTMLIonLoadingElement) {
    this.productService.tambahProduk(
      this.nama.trim(),
      finalImageUrl,
      this.kategori,
      Number(this.hargaBeli),
      Number(this.hargaJual),
      Number(this.stok),
      this.deskripsi.trim()
    ).subscribe({
      next: async (res: any) => {
        await loading.dismiss();
        this.isSaving = false;
        if (res && res.result === 'success') {
          this.aturUlangForm();
          const ok = await this.alertCtrl.create({
            header: 'Berhasil',
            message: 'Produk baru berhasil disimpan ke database!',
            buttons: [{ text: 'OK', handler: () => this.router.navigate(['/produk']) }]
          });
          await ok.present();
        } else {
          this.tampilkanAlertError(res?.message || 'Gagal menyimpan produk.');
        }
      },
      error: () => {
        this.gagalSimpan(loading, 'Tidak dapat menghubungi server saat menyimpan produk.');
      }
    });
  }

  private async gagalSimpan(loading: HTMLIonLoadingElement, pesan: string) {
    await loading.dismiss();
    this.isSaving = false;
    await this.tampilkanAlertError(pesan);
  }

  private async tampilkanAlertError(pesan: string) {
    const errAlert = await this.alertCtrl.create({
      header: 'Gagal Menyimpan',
      message: pesan,
      buttons: ['OK']
    });
    await errAlert.present();
  }

  aturUlangForm() {
    this.nama = '';
    this.gambar = '';
    this.base64 = '';
    this.cameraError = '';
    this.imageType = 'URL';
    this.kategori = '';
    this.hargaBeli = 0;
    this.hargaJual = 0;
    this.stok = 0;
    this.deskripsi = '';
  }
}