import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AlertController, LoadingController } from '@ionic/angular/lazy';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { ProductService } from '../services/product';

@Component({
  selector: 'app-produkedit',
  templateUrl: './produkedit.page.html',
  styleUrls: ['./produkedit.page.scss'],
  standalone: false,
})
export class ProdukeditPage implements OnInit {
  editNama: string = '';
  editGambar: string = '';
  editKategori: string = '';
  editHargaBeli: number = 0;
  editHargaJual: number = 0;
  editStok: number = 0;
  editDeskripsi: string = '';
  editId: number = 0;

  imageType: string = 'URL';
  base64: string = '';
  cameraError: string = '';
  isLoading: boolean = false;
  isSaving: boolean = false;
  produkDitemukan: boolean = false;
  errorMessage: string = '';

  get namaValid(): boolean { return this.editNama.trim().length >= 3; }
  get kategoriValid(): boolean { return this.editKategori.length > 0; }
  get hargaBeliValid(): boolean { return this.editHargaBeli > 0; }
  get hargaJualValid(): boolean { return this.editHargaJual > 0; }
  get stokValid(): boolean {
    return this.editStok !== null
      && this.editStok !== undefined
      && String(this.editStok).trim() !== ''
      && !isNaN(Number(this.editStok))
      && Number(this.editStok) >= 0;
  }
  get deskripsiValid(): boolean { return this.editDeskripsi.trim().length > 0; }
  get formValid(): boolean {
    return this.namaValid && this.kategoriValid && this.hargaBeliValid
      && this.hargaJualValid && this.stokValid && this.deskripsiValid;
  }

  constructor(
    private productService: ProductService,
    private router: Router,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef,
    private alertCtrl: AlertController,
    private loadingCtrl: LoadingController
  ) { }

  ngOnInit() {
    this.route.params.subscribe(params => {
      const rawId = params['id'] || '';
      this.muatDataEdit(rawId);
    });
  }

  //ambil data produk lama ke form edit
  async muatDataEdit(rawId: string) {
    this.isLoading = true;
    this.produkDitemukan = false;
    this.errorMessage = '';
    this.cdr.markForCheck();

    const id = Number(rawId);
    if (!rawId || isNaN(id) || id <= 0) {
      this.isLoading = false;
      this.errorMessage = `ID produk "${rawId}" tidak valid untuk diedit.`;
      this.cdr.detectChanges();
      return;
    }

    this.editId = id;
    try {
      const hasil = await this.productService.ambilProdukDetailDenganCache(id);
      if (hasil.product) {
        this.produkDitemukan = true;
        this.editNama = hasil.product.name;
        this.editGambar = hasil.product.image;
        this.editKategori = hasil.product.category;
        this.editHargaBeli = hasil.product.buyPrice;
        this.editHargaJual = hasil.product.sellPrice;
        this.editStok = hasil.product.stock;
        this.editDeskripsi = hasil.product.description;
      } else {
        this.errorMessage = hasil.errorMsg || `Produk dengan ID #${id} tidak ditemukan.`;
      }
    } catch (err) {
      this.errorMessage = 'Gagal memuat data produk untuk diedit.';
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  //ambil foto dari kamera/galeri dengan batas 1024px dan tangani penolakan izin
  async ambilFoto(sourceType: 'camera' | 'gallery' = 'camera') {
    this.cameraError = '';

    try {
      const image = await Camera.getPhoto({
        quality: 60,
        width: 1024,
        height: 1024,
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

  //tawarkan pindah ke mode Link URL jika kamera gagal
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

  //upload foto baru (jika ada) lalu update
  async perbaruiProduk() {
    if (!this.formValid || !this.produkDitemukan || this.isSaving) return;

    if (!navigator.onLine) {
      const offlineAlert = await this.alertCtrl.create({
        header: 'Butuh Koneksi Internet',
        message: 'Perubahan data produk hanya dapat disimpan saat perangkat online.',
        buttons: ['OK']
      });
      await offlineAlert.present();
      return;
    }

    this.isSaving = true;
    const loading = await this.loadingCtrl.create({ message: 'Memperbarui produk...' });
    await loading.present();

    if (this.imageType === 'Camera' && this.base64) {
      this.productService.unggahGambar(this.editNama.trim(), this.base64).subscribe({
        next: (uploadRes: any) => {
          if (uploadRes && uploadRes.result === 'success') {
            this.kirimPembaruan(uploadRes.url, loading);
          } else {
            this.tampilkanError(loading, uploadRes?.message || 'Gagal upload foto baru.');
          }
        },
        error: () => this.tampilkanError(loading, 'Gagal terhubung ke upload_image.php saat update.')
      });
    } else {
      this.kirimPembaruan(this.editGambar.trim(), loading);
    }
  }

  //kirim perubahan data produk ke server
  private kirimPembaruan(finalUrl: string, loading: HTMLIonLoadingElement) {
    this.productService.ubahProduk(
      this.editId,
      this.editNama.trim(),
      finalUrl,
      this.editKategori,
      Number(this.editHargaBeli),
      Number(this.editHargaJual),
      Number(this.editStok),
      this.editDeskripsi.trim()
    ).subscribe({
      next: async (res: any) => {
        await loading.dismiss();
        this.isSaving = false;
        if (res && res.result === 'success') {
          const ok = await this.alertCtrl.create({
            header: 'Berhasil',
            message: 'Produk berhasil diperbarui di database!',
            buttons: [{ text: 'OK', handler: () => this.router.navigate(['/produk']) }]
          });
          await ok.present();
        } else {
          const fail = await this.alertCtrl.create({
            header: 'Gagal Update',
            message: res?.message || 'Terjadi kesalahan saat update.',
            buttons: ['OK']
          });
          await fail.present();
        }
      },
      error: () => this.tampilkanError(loading, 'Gagal menghubungi server update_product.php.')
    });
  }

  private async tampilkanError(loading: HTMLIonLoadingElement, pesan: string) {
    await loading.dismiss();
    this.isSaving = false;
    const alert = await this.alertCtrl.create({
      header: 'Error',
      message: pesan,
      buttons: ['OK']
    });
    await alert.present();
  }
}