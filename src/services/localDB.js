// ============================================================
// localDB — minimal localStorage CRUD helper
// ============================================================
const localDB = {
    getAll(key) {
        try {
            return JSON.parse(localStorage.getItem(key)) || [];
        } catch {
            return [];
        }
    },
    save(key, data) {
        localStorage.setItem(key, JSON.stringify(data));
    },
    newId() {
        return crypto.randomUUID();
    }
};

export default localDB;
