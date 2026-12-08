import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import type { PersistedStore, RawInvoiceRow } from '../types/invoice';

interface FirestoreRowMap {
  d: string;
  no: number;
  c: string | null;
  q: number | null;
  it: string | null;
  p: number | null;
  g: number | null;
  dc: number | null;
  t: number | null;
  n: number | null;
  v: number | null;
  ca: number | null;
  cd: number | null;
  ck: number | null;
  ar: number | null;
  st: string | null;
  by: string | null;
}

const CHUNK_SIZE = 100;

function rowToMap(r: RawInvoiceRow): FirestoreRowMap {
  return {
    d: r[0],
    no: r[1],
    c: r[2] ?? null,
    q: r[3] ?? null,
    it: r[4] ?? null,
    p: r[5] ?? null,
    g: r[6] ?? null,
    dc: r[7] ?? null,
    t: r[8] ?? null,
    n: r[9] ?? null,
    v: r[10] ?? null,
    ca: r[11] ?? null,
    cd: r[12] ?? null,
    ck: r[13] ?? null,
    ar: r[14] ?? null,
    st: r[15] ?? null,
    by: r[16] ?? null,
  };
}

function mapToRow(m: FirestoreRowMap): RawInvoiceRow {
  return [
    m.d,
    m.no,
    m.c ?? null,
    m.q ?? null,
    m.it ?? null,
    m.p ?? null,
    m.g ?? null,
    m.dc ?? null,
    m.t ?? null,
    m.n ?? null,
    m.v ?? null,
    m.ca ?? null,
    m.cd ?? null,
    m.ck ?? null,
    m.ar ?? null,
    m.st ?? null,
    m.by ?? null,
  ];
}

export async function ensureUserProfile(user: User): Promise<{ hideSample: boolean }> {
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  const email = user.email || 'user@example.com';
  const displayName = user.displayName ? user.displayName.slice(0, 120) : undefined;
  const photoURL = user.photoURL ? user.photoURL.slice(0, 1000) : undefined;

  if (!snap.exists()) {
    try {
      await setDoc(userRef, {
        uid: user.uid,
        email,
        ...(displayName ? { displayName } : {}),
        ...(photoURL ? { photoURL } : {}),
        hideSample: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
    return { hideSample: false };
  }

  const data = snap.data() as {
    email?: string;
    displayName?: string;
    photoURL?: string;
    hideSample?: boolean;
  };

  const needsProfileRefresh =
    data.email !== email ||
    (displayName && data.displayName !== displayName) ||
    (photoURL && data.photoURL !== photoURL);

  if (needsProfileRefresh) {
    try {
      await updateDoc(userRef, {
        email,
        ...(displayName ? { displayName } : {}),
        ...(photoURL ? { photoURL } : {}),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, userPath);
    }
  }

  return { hideSample: Boolean(data.hideSample) };
}

export async function setCloudHideSample(
  uid: string,
  hideSample: boolean,
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      hideSample,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadCloudStore(user: User): Promise<PersistedStore> {
  const { hideSample } = await ensureUserProfile(user);
  const datasetsPath = `users/${user.uid}/datasets`;
  const datasetsCol = collection(db, 'users', user.uid, 'datasets');

  let dsSnap;
  try {
    const q = query(
      datasetsCol,
      where('ownerId', '==', user.uid),
      orderBy('createdAt', 'asc'),
      limit(100),
    );
    dsSnap = await getDocs(q);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, datasetsPath);
  }

  const datasets: Record<string, RawInvoiceRow[]> = {};
  for (const dsDoc of dsSnap.docs) {
    const meta = dsDoc.data() as { name: string };
    const chunksPath = `users/${user.uid}/datasets/${dsDoc.id}/chunks`;
    const chunksCol = collection(db, 'users', user.uid, 'datasets', dsDoc.id, 'chunks');

    let chunkSnap;
    try {
      const cq = query(
        chunksCol,
        where('ownerId', '==', user.uid),
        orderBy('chunkIndex', 'asc'),
        limit(500),
      );
      chunkSnap = await getDocs(cq);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, chunksPath);
    }

    const rows: RawInvoiceRow[] = [];
    for (const ch of chunkSnap.docs) {
      const cData = ch.data() as { rows?: FirestoreRowMap[] };
      if (Array.isArray(cData.rows)) {
        for (const m of cData.rows) {
          rows.push(mapToRow(m));
        }
      }
    }
    if (meta.name && rows.length > 0) {
      datasets[meta.name] = rows;
    }
  }

  return { datasets, hideSample };
}

export async function deleteCloudDatasetByName(
  uid: string,
  fileName: string,
): Promise<void> {
  const datasetsPath = `users/${uid}/datasets`;
  const datasetsCol = collection(db, 'users', uid, 'datasets');

  let dsSnap;
  try {
    const q = query(
      datasetsCol,
      where('ownerId', '==', uid),
      where('name', '==', fileName),
      limit(20),
    );
    dsSnap = await getDocs(q);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, datasetsPath);
  }

  for (const dsDoc of dsSnap.docs) {
    await deleteDatasetAndChunks(uid, dsDoc.id);
  }
}

async function deleteDatasetAndChunks(uid: string, datasetId: string): Promise<void> {
  const chunksPath = `users/${uid}/datasets/${datasetId}/chunks`;
  const chunksCol = collection(db, 'users', uid, 'datasets', datasetId, 'chunks');

  let chunkSnap;
  try {
    const cq = query(chunksCol, where('ownerId', '==', uid), limit(500));
    chunkSnap = await getDocs(cq);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, chunksPath);
  }

  const refs = chunkSnap.docs.map((d) => d.ref);
  const dsRef = doc(db, 'users', uid, 'datasets', datasetId);

  // Batch delete chunks (max 400 per batch) and finally the dataset doc
  for (let i = 0; i < refs.length; i += 400) {
    const batch = writeBatch(db);
    for (const ref of refs.slice(i, i + 400)) {
      batch.delete(ref);
    }
    if (i + 400 >= refs.length) {
      batch.delete(dsRef);
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${uid}/datasets/${datasetId}`);
    }
  }

  if (refs.length === 0) {
    const batch = writeBatch(db);
    batch.delete(dsRef);
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${uid}/datasets/${datasetId}`);
    }
  }
}

export async function saveCloudDataset(
  uid: string,
  fileName: string,
  rows: RawInvoiceRow[],
): Promise<void> {
  if (!rows.length) return;
  const safeName = fileName.slice(0, 200);

  // Remove any previous version with the same filename first so chunk IDs are clean creates
  await deleteCloudDatasetByName(uid, safeName);

  let minDate = rows[0][0];
  let maxDate = rows[0][0];
  for (const r of rows) {
    if (r[0] < minDate) minDate = r[0];
    if (r[0] > maxDate) maxDate = r[0];
  }

  const chunks: FirestoreRowMap[][] = [];
  for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
    chunks.push(rows.slice(i, i + CHUNK_SIZE).map(rowToMap));
  }

  const datasetId = `ds_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const dsRef = doc(db, 'users', uid, 'datasets', datasetId);
  const dsPath = `users/${uid}/datasets/${datasetId}`;

  const firstBatch = writeBatch(db);
  firstBatch.set(dsRef, {
    ownerId: uid,
    name: safeName,
    rowCount: rows.length,
    chunkCount: chunks.length,
    minDate,
    maxDate,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const firstLimit = Math.min(chunks.length, 399);
  for (let idx = 0; idx < firstLimit; idx++) {
    const chunkRef = doc(db, 'users', uid, 'datasets', datasetId, 'chunks', `c${idx}`);
    firstBatch.set(chunkRef, {
      ownerId: uid,
      datasetId,
      chunkIndex: idx,
      rows: chunks[idx],
      createdAt: serverTimestamp(),
    });
  }

  try {
    await firstBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, dsPath);
  }

  for (let i = firstLimit; i < chunks.length; i += 400) {
    const batch = writeBatch(db);
    for (let j = i; j < Math.min(chunks.length, i + 400); j++) {
      const chunkRef = doc(db, 'users', uid, 'datasets', datasetId, 'chunks', `c${j}`);
      batch.set(chunkRef, {
        ownerId: uid,
        datasetId,
        chunkIndex: j,
        rows: chunks[j],
        createdAt: serverTimestamp(),
      });
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `${dsPath}/chunks`);
    }
  }
}

export async function clearAllCloudDatasets(uid: string): Promise<void> {
  const datasetsPath = `users/${uid}/datasets`;
  const datasetsCol = collection(db, 'users', uid, 'datasets');

  let dsSnap;
  try {
    const q = query(datasetsCol, where('ownerId', '==', uid), limit(100));
    dsSnap = await getDocs(q);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, datasetsPath);
  }

  for (const dsDoc of dsSnap.docs) {
    await deleteDatasetAndChunks(uid, dsDoc.id);
  }
}
