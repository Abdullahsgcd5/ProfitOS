import https from 'https';
import fs from 'fs';

const envFile = fs.readFileSync('.env', 'utf-8');
const supabaseUrlMatch = envFile.match(/VITE_SUPABASE_URL="(.*?)"/);
const supabaseKeyMatch = envFile.match(/VITE_SUPABASE_ANON_KEY="(.*?)"/);

if (!supabaseUrlMatch || !supabaseKeyMatch) {
    console.error("Missing Supabase credentials in .env");
    process.exit(1);
}

const url = `${supabaseUrlMatch[1]}/rest/v1/`;
const options = {
    headers: {
        'apikey': supabaseKeyMatch[1],
        'Authorization': `Bearer ${supabaseKeyMatch[1]}`,
        'Accept': 'application/openapi+json'
    }
};

https.get(url, options, (res) => {
    let data = '';
    res.on('data', (chunk) => {
        data += chunk;
    });
    res.on('end', () => {
        if (res.statusCode !== 200) {
            console.error(`Error fetching OpenAPI spec: ${res.statusCode} ${data}`);
            return;
        }
        const spec = JSON.parse(data);

        if (spec.paths) {
            const tables = Object.keys(spec.paths)
                .filter(path => path !== '/')
                .map(path => path.substring(1).split('?')[0]); // Remove leading slash and query params

            const uniqueTables = [...new Set(tables)];
            console.log("Found Tables:", uniqueTables);

            // Let's print out the definition if available in spec.definitions (OpenAPI 2.0 uses definitions, 3.0 uses components.schemas)
            if (spec.definitions) {
                console.log("Definitions structure:", Object.keys(spec.definitions));
            } else if (spec.components && spec.components.schemas) {
                console.log("Schema definitions structure:", Object.keys(spec.components.schemas));
            } else {
                console.log("No definitions or components.schemas found.");
                // Fallback: try to extract from paths GET response schema
                uniqueTables.forEach(table => {
                    const getPath = spec.paths['/' + table]?.get;
                    if (getPath && getPath.responses && getPath.responses['200'] && getPath.responses['200'].schema) {
                        console.log(`Table ${table} GET schema:`, JSON.stringify(getPath.responses['200'].schema, null, 2));
                    } else {
                        console.log(`Table ${table} GET schema not found in paths`);
                    }
                });
            }

        } else {
            console.log("No paths found in OpenAPI spec.");
        }
    });
}).on('error', (err) => {
    console.error("Error: ", err.message);
});
