const { or } = require("@prisma/orm-postgres/orm-client");

async function fetchDocuments(userId, db) {
    try {
        const plan = db.sql.public.Document
            .select(
                "id",
                "name",
                "userId",
                "createdAt",
                "updatedAt"
            )
            .where((f, fns) =>
                fns.or(
                    fns.eq(f.userId, userId),
                    fns.raw`${userId} = ANY(${f.collaborators})`
                        .returns("pg/bool@1")
                )
            ) // find all documents where the user is either the owner or a collaborator
            .build();

        const docs = await db.query(plan);

        console.log(`Documents for user ${userId} fetched!`); // successfuly retrieved all documents
        return docs;
    } catch (err) {
        console.log(`Error ${err} occurred while fetching documents!`);
        throw err;
    }
}


async function fetchDocumentContent(userId, docId, db) {
    try {
        const query = db.sql.public.Document
            .select("id", "name", "content", "collaborators")
            .where((f, fns) =>
                fns.eq(f.id, docId)
            )
            .where((f, fns) =>
                fns.or(
                    fns.eq(f.userId, userId),
                    fns.raw`${userId} = ANY(${f.collaborators})`.returns("pg/bool@1")
                )
            ) // check whether the user is either the owner or a collaborator
            .build();

        const [doc] = await db.query(query);

        if (doc) {
            console.log(`Content ${docId} of document ${docId} retrieved successfully!`); // successfuly retrieved content of given document
        } else {
            console.log(`Document ${docId} not found!`);
        }

        return doc ?? null;
    } catch (err) {
        console.log(`Error ${err} occurred while fetching document ${docId}!`);
        throw err;
    }
}


async function updateDocument(userId, docId, docTitle, docContent, db) {
    try {
        const query = db.sql.public.Document
            .update({
                name: docTitle,
                content: docContent
            })
            .where((f, fns) =>
                fns.eq(f.id, docId)
            ) // find specified document by id
            .where((f, fns) =>
                fns.or(
                    fns.eq(f.userId, userId),
                    fns.raw`${userId} = ANY(${f.collaborators})`.returns("pg/bool@1")
                )
            ) // check whether the user is the owner or a collaborator of the document
            .build();

        await db.query(query);

        const doc = fetchDocumentContent(userId, docId, db);
        console.log(`Doc '${docTitle}' of user ${userId} updated!`);

        return doc;
    } catch (err) {
        console.log(`Error ${err} occurred while updating document!`);
        throw err;
    }
}


async function saveDocument(userId, docTitle, docContent, db) {
    try {
        const doc = await db.orm.public.Document
            .select("id", "name", "createdAt", "updatedAt")
            .create({
                name: docTitle,
                userId: userId,
                content: docContent
            }); // creates new document with the given title and content for the user

        if (doc) {
            console.log(`Document ${doc.id} of user ${userId} saved successfully!`);
        } else {
            console.log(`Document could not be saved!`);
        }

        return doc;
    } catch (err) {
        console.log(`Error ${err} occurred while saving document!`);
        throw err;
    }
}


async function deleteDocument(userId, docId, db) {
    try {
        const doc = await db.orm.public.Document
            .where({ userId: userId })
            .where({ id: docId })
            .delete(); // find document by id and userid

        if (doc) {
            console.log(`Document ${docId} of user ${userId} deleted successfully!`);
        } else {
            console.log(`Document ${docId} not found!`);
        }

        return doc;
    } catch (err) {
        console.log(`Error ${err} occurred while deleting document ${docId}!`);
        throw err;
    }
}


async function fetchUsers(userId, db) {
    try {
        const users = await db.orm.public.User
            .where((user) => user.id.neq(userId)) // exclude the document owner
            .select("id", "email")
            .all();

        console.log(`All users fetched!`); // successfuly retrieved all users
        return users;
    } catch (err) {
        console.log(`Error ${err} occurred while fetching users!`);
        throw err;
    }
}


async function shareDocument(userId, docId, collaborators, db) {
    try {
        const doc = await db.orm.public.Document
            .where({ userId: userId })
            .where({ id: docId })
            .update({ collaborators: collaborators }); // update the document with the new collaborators

        console.log(`Document of user ${userId} shared!`); // shared document with selected collaborators
        return doc;
    } catch (err) {
        console.log(`Error ${err} occurred while sharing document!`);
        throw err;
    }
}


module.exports = { fetchDocuments, fetchDocumentContent, updateDocument, saveDocument, deleteDocument, fetchUsers, shareDocument };