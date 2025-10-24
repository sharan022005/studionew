'use client';
import { useState, useEffect } from 'react';
import { onSnapshot, Query, DocumentData, FirestoreError } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export function useCollection<T>(
  query: Query<DocumentData> | null,
) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<FirestoreError | null>(null);

  useEffect(() => {
    if (!query) {
      setData([]);
      setLoading(false);
      return;
    }

    const unsubscribe = onSnapshot(query, (snapshot) => {
      const result: T[] = [];
      snapshot.forEach((doc) => {
        result.push({ id: doc.id, ...doc.data() } as T);
      });
      setData(result);
      setLoading(false);
      setError(null);
    }, (err) => {
      const permissionError = new FirestorePermissionError({
        path: query.path,
        operation: 'list',
      });
      errorEmitter.emit('permission-error', permissionError);
      setError(err);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [query]);

  return { data, loading, error };
}
