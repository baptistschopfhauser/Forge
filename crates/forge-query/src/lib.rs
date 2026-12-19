use std::sync::Mutex;

static DOCS: Mutex<Vec<(String, String)>> = Mutex::new(Vec::new());

#[no_mangle]
pub extern "C" fn alloc(size: usize) -> *mut u8 {
    let mut buf = Vec::<u8>::with_capacity(size);
    let ptr = buf.as_mut_ptr();
    std::mem::forget(buf);
    ptr
}

/// Zeilen `id\thaystack`. Baut den Suchindex einmal.
#[no_mangle]
pub unsafe extern "C" fn load(ptr: *const u8, len: usize) {
    let bytes = std::slice::from_raw_parts(ptr, len);
    let text = String::from_utf8_lossy(bytes);
    let docs = text
        .lines()
        .filter_map(|line| {
            let (id, hay) = line.split_once('\t')?;
            if id.is_empty() {
                return None;
            }
            Some((id.to_string(), hay.to_string()))
        })
        .collect();
    *DOCS.lock().unwrap_or_else(|err| err.into_inner()) = docs;
}

/// Alle Tokens müssen im Haystack vorkommen. Rückgabe: ptr in den hohen 32 Bit, Länge in den niedrigen.
#[no_mangle]
pub unsafe extern "C" fn query(ptr: *const u8, len: usize) -> u64 {
    let bytes = std::slice::from_raw_parts(ptr, len);
    let q = String::from_utf8_lossy(bytes);
    let tokens: Vec<String> = q.split_whitespace().map(|token| token.to_string()).collect();
    let docs = DOCS.lock().unwrap_or_else(|err| err.into_inner());
    let mut out = String::new();
    for (id, hay) in docs.iter() {
        if tokens.iter().all(|token| hay.contains(token)) {
            if !out.is_empty() {
                out.push('\n');
            }
            out.push_str(id);
        }
    }
    drop(docs);
    let bytes = out.into_bytes();
    let len = bytes.len() as u64;
    let ptr = bytes.as_ptr() as u64;
    std::mem::forget(bytes);
    (ptr << 32) | len
}
